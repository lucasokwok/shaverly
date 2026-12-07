import { and, asc, desc, eq, gt, inArray, isNull, lte, ne, or, sql, type SQL } from "drizzle-orm";
import type { DecisaoDeAgendamento } from "../nucleo/agendamento.js";
import { equipeParaEscolha } from "../nucleo/escolha.js";
import { decidirGeracao, escolherEmail, prefixoDoBalcao } from "../nucleo/conta-do-balcao.js";
import type { decidirConvite } from "../nucleo/convite.js";
import type { lerBarbeiro } from "../nucleo/barbeiro.js";
import {
  decidirCancelamento,
  eAssinante,
  vigente,
  type aoEncerrarCobranca,
  type aplicarPagamento,
  type decidirAssinatura,
} from "../nucleo/assinatura.js";
import { caiComOCancelamento, preverUso, saldoDoCiclo, recusaDoPlano, usaOPlano, pagamentoDoPlano, venceSemPagamento, type UsoDoPlano } from "../nucleo/cota.js";
import type { Acesso } from "../nucleo/permissao.js";
import type { PedidoDePlano } from "../nucleo/plano.js";
import type { Criterio } from "../nucleo/sem-preferencia.js";
import type { ConfiguracaoDoServico, DadosDoServico } from "../nucleo/servico.js";
import { recusaDaMudanca, recusaDoCadastro } from "../nucleo/reservas.js";
import {
  situacaoAtual,
  intervaloOcupado,
  type DecisaoDeSituacao,
  type Registro,
} from "../nucleo/situacao.js";
import type { Banco } from "./banco.js";
import {
  agendamentos,
  assinaturas,
  pagamentosDeAssinaturas,
  barbearias,
  convitesDeBarbeiros,
  fichasDeClientes,
  contasDeClientes,
  expedientes,
  acessosDaEquipe,
  planos,
  profissionais,
  servicos,
  servicosDosPlanos,
  vinculos,
} from "./esquema.js";

type Transacao = Parameters<Parameters<Banco["db"]["transaction"]>[0]>[0];
type AgendamentoAceito = Extract<DecisaoDeAgendamento, { ok: true }>;

// Codigo do PostgreSQL para a restricao que impede sobreposicao (ADR 0006).
function violouExclusao(erro: unknown) {
  const causa = erro instanceof Error ? erro.cause : undefined;
  return typeof causa === "object" && causa !== null && "code" in causa && causa.code === "23P01";
}

// Codigo do PostgreSQL para valor repetido em coluna unica.
function violouUnicidade(erro: unknown) {
  const causa = erro instanceof Error ? erro.cause : undefined;
  return typeof causa === "object" && causa !== null && "code" in causa && causa.code === "23505";
}

// Uma gravacao por vez para cada profissional. Sem esta trava, a restricao de
// exclusao pode terminar em deadlock entre pedidos simultaneos (ADR 0006).
function travarProfissional(tx: Transacao, barbeariaId: string, profissionalId: string) {
  return tx
    .select({ id: profissionais.id })
    .from(profissionais)
    .where(and(eq(profissionais.barbeariaId, barbeariaId), eq(profissionais.id, profissionalId)))
    .for("no key update");
}

// Uma gravacao por vez para cada cadastro, pois as regras de reservas simultaneas
// nao tem restricao no banco (ADR 0006). Sempre depois da trava do profissional.
function travarCadastro(tx: Transacao, barbeariaId: string, fichaId: string) {
  return tx
    .select({ id: fichasDeClientes.id })
    .from(fichasDeClientes)
    .where(
      and(eq(fichasDeClientes.barbeariaId, barbeariaId), eq(fichasDeClientes.id, fichaId)),
    )
    .for("no key update");
}

const registro = {
  inicio: agendamentos.inicio,
  fim: agendamentos.fim,
  situacao: agendamentos.situacao,
  situacaoAlteradaEm: agendamentos.situacaoAlteradaEm,
  terminadoEm: agendamentos.terminadoEm,
  canceladoPor: agendamentos.canceladoPor,
};

type Linha = {
  agendamento: typeof agendamentos.$inferSelect;
  cadastro: typeof fichasDeClientes.$inferSelect | null;
  assinatura: typeof assinaturas.$inferSelect | null;
  servico: string;
  profissional: string;
  fuso: string;
};

function paraLeitura({ agendamento: a, cadastro, assinatura, servico, profissional, fuso }: Linha) {
  return {
    id: a.id,
    inicio: a.inicio,
    fim: a.fim,
    situacao: a.situacao,
    situacaoAlteradaEm: a.situacaoAlteradaEm,
    terminadoEm: a.terminadoEm,
    canceladoPor: a.canceladoPor,
    fuso,
    precoCentavos: a.precoCentavos,
    servico,
    profissional,
    atendido: a.nomeDoAtendido ?? cadastro!.nome,
    responsavel: a.nomeDoAtendido && cadastro ? cadastro.nome : null,
    telefone: cadastro?.telefone ?? null,
    peloPlano: a.assinaturaId !== null,
    ...pagamentoDoPlano(a, assinatura, fuso),
  };
}

// Horarios ocupados por um cadastro, com qualquer profissional, que terminam depois de desde.
async function reservas(
  executor: Banco["db"] | Transacao,
  barbeariaId: string,
  cadastro: SQL,
  desde: Date,
  excetoId?: string,
) {
  const linhas = await executor
    .select({
      ...registro,
      nomeDoAtendido: agendamentos.nomeDoAtendido,
      servico: servicos.nome,
      profissional: profissionais.nome,
    })
    .from(agendamentos)
    .innerJoin(fichasDeClientes, eq(fichasDeClientes.id, agendamentos.fichaId))
    .innerJoin(servicos, eq(servicos.id, agendamentos.servicoId))
    .innerJoin(profissionais, eq(profissionais.id, agendamentos.profissionalId))
    .where(
      and(
        eq(agendamentos.barbeariaId, barbeariaId),
        cadastro,
        gt(agendamentos.fim, desde),
        excetoId ? ne(agendamentos.id, excetoId) : undefined,
      ),
    )
    .orderBy(asc(agendamentos.inicio), asc(agendamentos.id));

  return linhas.flatMap((linha) => {
    const intervalo = intervaloOcupado(linha);
    if (!intervalo) return [];
    const { nomeDoAtendido, servico, profissional } = linha;
    return { ...intervalo, titular: nomeDoAtendido === null, servico, profissional };
  });
}

// A assinatura que atende a condicao, com os fatos para a regra das cotas. Chamada com o
// cadastro travado, para pedidos simultaneos nao passarem da cota.
async function fatosDoPlano(tx: Transacao, barbeariaId: string, condicao: SQL) {
  const [assinatura] = await tx
    .select({
      id: assinaturas.id,
      planoId: assinaturas.planoId,
      situacao: assinaturas.situacao,
      cicloInicio: assinaturas.cicloInicio,
      cicloFim: assinaturas.cicloFim,
      fuso: barbearias.fuso,
    })
    .from(assinaturas)
    .innerJoin(barbearias, eq(barbearias.id, assinaturas.barbeariaId))
    .where(and(eq(assinaturas.barbeariaId, barbeariaId), condicao));
  if (!assinatura) return null;
  const inclusos = await tx
    .select()
    .from(servicosDosPlanos)
    .where(
      and(
        eq(servicosDosPlanos.barbeariaId, barbeariaId),
        eq(servicosDosPlanos.planoId, assinatura.planoId),
      ),
    );
  const marcados = await tx
    .select({
      servicoId: agendamentos.servicoId,
      inicio: agendamentos.inicio,
      nomeDoAtendido: agendamentos.nomeDoAtendido,
    })
    .from(agendamentos)
    .where(
      and(
        eq(agendamentos.barbeariaId, barbeariaId),
        eq(agendamentos.assinaturaId, assinatura.id),
        ne(agendamentos.situacao, "cancelado"),
      ),
    );
  const usos = marcados.map((m) => ({ ...m, titular: m.nomeDoAtendido === null }));
  const fatos = { fuso: assinatura.fuso, assinatura: { ...assinatura, servicos: inclusos }, usos };
  return { id: assinatura.id, planoId: assinatura.planoId, fatos };
}

// As assinaturas da ficha, e a que ainda vale: nao cancelada, ou com o ciclo pago em curso.
async function assinaturaVigente(tx: Transacao, barbeariaId: string, fichaId: string, agora: Date) {
  const doCliente = await tx
    .select({
      id: assinaturas.id,
      situacao: assinaturas.situacao,
      cicloFim: assinaturas.cicloFim,
      fuso: barbearias.fuso,
    })
    .from(assinaturas)
    .innerJoin(barbearias, eq(barbearias.id, assinaturas.barbeariaId))
    .where(and(eq(assinaturas.barbeariaId, barbeariaId), eq(assinaturas.fichaId, fichaId)));
  return doCliente.find((a) => vigente(a, { fuso: a.fuso, agora })) ?? null;
}

async function fatosDaVigente(tx: Transacao, barbeariaId: string, fichaId: string, agora: Date) {
  const atual = await assinaturaVigente(tx, barbeariaId, fichaId, agora);
  return atual ? fatosDoPlano(tx, barbeariaId, eq(assinaturas.id, atual.id)) : null;
}

// Os agendamentos que o cancelamento da assinatura derruba (RF-087), com o que a
// confirmacao mostra.
async function agendamentosQueCaem(
  tx: Transacao,
  barbeariaId: string,
  assinatura: { id: string; cicloFim: Date | null },
  agora: Date,
) {
  const marcados = await tx
    .select({
      id: agendamentos.id,
      inicio: agendamentos.inicio,
      situacao: agendamentos.situacao,
      fuso: barbearias.fuso,
      servico: servicos.nome,
      profissional: profissionais.nome,
      dependente: agendamentos.nomeDoAtendido,
    })
    .from(agendamentos)
    .innerJoin(barbearias, eq(barbearias.id, agendamentos.barbeariaId))
    .innerJoin(servicos, eq(servicos.id, agendamentos.servicoId))
    .innerJoin(profissionais, eq(profissionais.id, agendamentos.profissionalId))
    .where(
      and(
        eq(agendamentos.barbeariaId, barbeariaId),
        eq(agendamentos.assinaturaId, assinatura.id),
        eq(agendamentos.situacao, "agendado"),
      ),
    )
    .orderBy(asc(agendamentos.inicio), asc(agendamentos.id));
  return marcados.filter((a) => caiComOCancelamento(a, assinatura, a.fuso, agora));
}

// A assinatura vigente do cadastro do telefone, com os fatos das cotas.
async function planoDoTelefone(tx: Transacao, barbeariaId: string, telefone: string, agora: Date) {
  const [ficha] = await tx
    .select({ id: fichasDeClientes.id })
    .from(fichasDeClientes)
    .where(
      and(eq(fichasDeClientes.barbeariaId, barbeariaId), eq(fichasDeClientes.telefone, telefone)),
    );
  return ficha ? fatosDaVigente(tx, barbeariaId, ficha.id, agora) : null;
}

// A assinatura pela qual o agendamento novo sai, ou null se for avulso.
async function assinaturaUsada(
  tx: Transacao,
  barbeariaId: string,
  fichaId: string,
  novo: UsoDoPlano,
  agora: Date,
) {
  const plano = await fatosDaVigente(tx, barbeariaId, fichaId, agora);
  return plano && usaOPlano(novo, plano.fatos) ? plano.id : null;
}

// Cancela o que venceu sem pagamento nas assinaturas em atraso (RF-086). Sem tarefa
// agendada, e chamado antes de cada consulta ou alteracao da agenda.
async function cancelarVencidos(tx: Transacao, barbeariaId: string, agora: Date, id?: string) {
  const emAtraso = await tx
    .select()
    .from(assinaturas)
    .where(
      and(
        eq(assinaturas.barbeariaId, barbeariaId),
        eq(assinaturas.situacao, "em-atraso"),
        id ? eq(assinaturas.id, id) : undefined,
      ),
    )
    .for("no key update");
  if (emAtraso.length === 0) return;
  const [barbearia] = await tx
    .select({ fuso: barbearias.fuso })
    .from(barbearias)
    .where(eq(barbearias.id, barbeariaId));
  for (const assinatura of emAtraso) {
    const marcados = await tx
      .select({ id: agendamentos.id, inicio: agendamentos.inicio, situacao: agendamentos.situacao })
      .from(agendamentos)
      .where(
        and(
          eq(agendamentos.barbeariaId, barbeariaId),
          eq(agendamentos.assinaturaId, assinatura.id),
          eq(agendamentos.situacao, "agendado"),
        ),
      );
    const vencidos = marcados.filter((m) => venceSemPagamento(m, assinatura, barbearia!.fuso, agora));
    if (vencidos.length === 0) continue;
    await tx
      .update(agendamentos)
      .set({ situacao: "cancelado", canceladoPor: "falta-de-pagamento", situacaoAlteradaEm: agora })
      .where(
        and(
          eq(agendamentos.barbeariaId, barbeariaId),
          inArray(agendamentos.id, vencidos.map((v) => v.id)),
        ),
      );
  }
}

export type Liberacao = Acesso & { contaId: string; email: string };

// Contas do servico de login com o e-mail, inclusive as que nunca chegaram as nossas tabelas
// (RD-026). A tabela e do Neon Auth: so e lida, e nao existe no banco local nem no CI.
async function contasNoLogin(db: Pick<Banco["db"], "execute">, email: string) {
  const tabela = await db.execute(sql`select to_regclass('neon_auth."user"') as nome`);
  if (!tabela.rows[0]?.nome) return 0;
  const contas = await db.execute(
    sql`select count(*)::int as total from neon_auth."user" where lower(email) = ${email}`,
  );
  return Number(contas.rows[0]?.total);
}

// Os e-mails que comecam com o prefixo, em minusculas, em qualquer lugar onde um e-mail vive
// na Shaverly e no login. O prefixo so tem letras, numeros e ponto, entao nao ha curinga nele.
async function emailsComPrefixo(db: Pick<Banco["db"], "execute">, prefixo: string) {
  const padrao = `${prefixo}%`;
  const achados = await db.execute(sql`
    select lower(email) as email from contas_de_clientes where lower(email) like ${padrao}
    union select lower(email) from acessos_da_equipe where lower(email) like ${padrao}
    union select lower(email) from convites_de_barbeiros where lower(email) like ${padrao}`);
  const emails = new Set(achados.rows.map((linha) => String(linha.email)));
  if ((await db.execute(sql`select to_regclass('neon_auth."user"') as nome`)).rows[0]?.nome) {
    const noLogin = await db.execute(
      sql`select lower(email) as email from neon_auth."user" where lower(email) like ${padrao}`,
    );
    for (const linha of noLogin.rows) emails.add(String(linha.email));
  }
  return emails;
}

// Toda consulta recebe a barbearia e filtra por ela (RD-005). A excecao e a liberacao
// de acesso, que e o que informa a barbearia de uma conta.
export function criarRepositorio({ db }: Banco) {
  // Agendamentos da barbearia com os nomes usados na agenda e no historico.
  function consultarAgendamentos(condicao: SQL | undefined, ordem: SQL[]) {
    return db
      .select({
        agendamento: agendamentos,
        cadastro: fichasDeClientes,
        assinatura: assinaturas,
        servico: servicos.nome,
        profissional: profissionais.nome,
        fuso: barbearias.fuso,
      })
      .from(agendamentos)
      .innerJoin(barbearias, eq(barbearias.id, agendamentos.barbeariaId))
      .innerJoin(servicos, eq(servicos.id, agendamentos.servicoId))
      .innerJoin(profissionais, eq(profissionais.id, agendamentos.profissionalId))
      .leftJoin(fichasDeClientes, eq(fichasDeClientes.id, agendamentos.fichaId))
      .leftJoin(
        assinaturas,
        and(
          eq(assinaturas.barbeariaId, agendamentos.barbeariaId),
          eq(assinaturas.id, agendamentos.assinaturaId),
        ),
      )
      .where(condicao)
      .orderBy(...ordem);
  }

  async function nomeDoCadastro(barbeariaId: string, telefone: string) {
    const [cadastro] = await db
      .select({ nome: fichasDeClientes.nome })
      .from(fichasDeClientes)
      .where(
        and(
          eq(fichasDeClientes.barbeariaId, barbeariaId),
          eq(fichasDeClientes.telefone, telefone),
        ),
      );
    return cadastro?.nome ?? null;
  }

  return {
    nomeDoCadastro,

    // false se o telefone ja tiver ficha na barbearia, que fica como esta (RF-077).
    async criarFicha(barbeariaId: string, ficha: { nome: string; telefone: string }) {
      const criadas = await db
        .insert(fichasDeClientes)
        .values({ barbeariaId, ...ficha })
        .onConflictDoNothing()
        .returning({ id: fichasDeClientes.id });
      return criadas.length > 0;
    },

    // As fichas da barbearia, com o login de quem tem conta (RF-076).
    fichas(barbeariaId: string) {
      return db
        .select({
          nome: fichasDeClientes.nome,
          telefone: fichasDeClientes.telefone,
          login: contasDeClientes.email,
        })
        .from(fichasDeClientes)
        .leftJoin(contasDeClientes, eq(contasDeClientes.id, fichasDeClientes.contaDeClienteId))
        .where(eq(fichasDeClientes.barbeariaId, barbeariaId))
        .orderBy(asc(fichasDeClientes.id));
    },

    async acessoDaConta(contaId: string) {
      const [linha] = await db
        .select({
          barbeariaId: acessosDaEquipe.barbeariaId,
          perfil: acessosDaEquipe.perfil,
          profissionalId: acessosDaEquipe.profissionalId,
        })
        .from(acessosDaEquipe)
        .where(eq(acessosDaEquipe.contaId, contaId));
      // O banco garante o profissional do barbeiro.
      return (linha as Acesso | undefined) ?? null;
    },

    // Para o cabecalho: a barbearia e, se a conta for de um profissional, o nome dele.
    async nomesDoAcesso({ barbeariaId, profissionalId }: Acesso) {
      const [linha] = await db
        .select({ barbearia: barbearias.nome, profissional: profissionais.nome })
        .from(barbearias)
        .leftJoin(
          profissionais,
          and(
            eq(profissionais.barbeariaId, barbearias.id),
            profissionalId ? eq(profissionais.id, profissionalId) : sql`false`,
          ),
        )
        .where(eq(barbearias.id, barbeariaId));
      // O banco garante a barbearia do acesso.
      return linha!;
    },

    async clienteDaConta(contaId: string) {
      const [linha] = await db
        .select({
          id: contasDeClientes.id,
          nome: contasDeClientes.nome,
          telefone: contasDeClientes.telefone,
          barbeariaFavoritaId: contasDeClientes.barbeariaFavoritaId,
        })
        .from(contasDeClientes)
        .where(eq(contasDeClientes.contaId, contaId));
      return linha ?? null;
    },

    // O e-mail repetido e recusado pelo servico de login (RD-020).
    async telefoneEmUso(telefone: string) {
      return (await db.$count(contasDeClientes, eq(contasDeClientes.telefone, telefone))) > 0;
    },

    // false se a conta, o e-mail ou o telefone ja tiverem conta de cliente.
    async criarCliente(cliente: { contaId: string; email: string; nome: string; telefone: string }) {
      return db
        .insert(contasDeClientes)
        .values(cliente)
        .then(() => true)
        .catch((erro: unknown) => {
          if (violouUnicidade(erro)) return false;
          throw erro;
        });
    },

    // Substitui o que a conta ou o e-mail tinham antes.
    async liberar(liberacao: Liberacao) {
      await db.transaction(async (tx) => {
        await tx
          .delete(acessosDaEquipe)
          .where(
            or(
              eq(acessosDaEquipe.contaId, liberacao.contaId),
              eq(acessosDaEquipe.email, liberacao.email),
            ),
          );
        await tx.insert(acessosDaEquipe).values(liberacao);
      });
    },

    async retirarLiberacao(email: string) {
      const retiradas = await db
        .delete(acessosDaEquipe)
        .where(eq(acessosDaEquipe.email, email))
        .returning({ contaId: acessosDaEquipe.contaId });
      return retiradas.length > 0;
    },

    reservasDoTelefone(barbeariaId: string, telefone: string, desde: Date) {
      return reservas(db, barbeariaId, eq(fichasDeClientes.telefone, telefone), desde);
    },

    // null remove a favorita (RF-054).
    async definirFavorita(clienteId: string, barbeariaId: string | null) {
      await db
        .update(contasDeClientes)
        .set({ barbeariaFavoritaId: barbeariaId })
        .where(eq(contasDeClientes.id, clienteId));
    },

    // Todas as barbearias, pelo nome, para o cliente escolher (RF-053).
    listarBarbearias() {
      return db
        .select({ id: barbearias.id, nome: barbearias.nome })
        .from(barbearias)
        .orderBy(asc(barbearias.nome), asc(barbearias.id));
    },

    async barbeariaExiste(barbeariaId: string) {
      return (await db.$count(barbearias, eq(barbearias.id, barbeariaId))) > 0;
    },

    async configuracao(barbeariaId: string) {
      const [barbearia] = await db
        .select({ fuso: barbearias.fuso, intervaloMinutos: barbearias.intervaloMinutos })
        .from(barbearias)
        .where(eq(barbearias.id, barbeariaId));
      if (!barbearia) throw new Error("Barbearia nao encontrada. Rode npm run db:preparar.");
      return barbearia;
    },

    async agendaDoProfissional(barbeariaId: string, profissionalId: string, agora: Date) {
      const expediente = await db
        .select({
          diaDaSemana: expedientes.diaDaSemana,
          inicioMinutos: expedientes.inicioMinutos,
          fimMinutos: expedientes.fimMinutos,
        })
        .from(expedientes)
        .where(
          and(
            eq(expedientes.barbeariaId, barbeariaId),
            eq(expedientes.profissionalId, profissionalId),
          ),
        );
      const registros = await db
        .select(registro)
        .from(agendamentos)
        .where(
          and(
            eq(agendamentos.barbeariaId, barbeariaId),
            eq(agendamentos.profissionalId, profissionalId),
            gt(agendamentos.fim, agora),
          ),
        );
      const ocupados = registros.flatMap((r) => intervaloOcupado(r) ?? []);
      return { expediente, ocupados };
    },

    async catalogo(barbeariaId: string) {
      const linhas = await db
        .select({ servico: servicos, profissional: profissionais })
        .from(servicos)
        .leftJoin(vinculos, eq(vinculos.servicoId, servicos.id))
        .leftJoin(profissionais, eq(profissionais.id, vinculos.profissionalId))
        .where(eq(servicos.barbeariaId, barbeariaId))
        .orderBy(asc(servicos.nome), asc(servicos.id), asc(profissionais.nome));

      const porId = new Map<
        string,
        {
          id: string;
          nome: string;
          duracaoMinutos: number;
          precoCentavos: number;
          profissionais: { id: string; nome: string }[];
        }
      >();
      for (const { servico, profissional } of linhas) {
        const { id, nome, duracaoMinutos, precoCentavos } = servico;
        const item = porId.get(id) ?? {
          id,
          nome,
          duracaoMinutos,
          precoCentavos,
          profissionais: [],
        };
        if (profissional) {
          item.profissionais.push({ id: profissional.id, nome: profissional.nome });
        }
        porId.set(id, item);
      }
      return [...porId.values()];
    },

    // Os barbeiros da barbearia, com a foto, e quem e o destaque (RD-026).
    async equipe(barbeariaId: string) {
      const barbeiros = await db
        .select({ id: profissionais.id, nome: profissionais.nome, foto: profissionais.foto })
        .from(profissionais)
        .where(eq(profissionais.barbeariaId, barbeariaId))
        .orderBy(asc(profissionais.nome), asc(profissionais.id));
      const [barbearia] = await db
        .select({ destaqueId: barbearias.destaqueId })
        .from(barbearias)
        .where(eq(barbearias.id, barbeariaId));
      return equipeParaEscolha(barbeiros, barbearia?.destaqueId ?? null);
    },

    // Os servicos com as comissoes e quem os realiza, e os profissionais que se pode marcar.
    async servicosDaBarbearia(barbeariaId: string) {
      const daBarbearia = await db
        .select({ id: profissionais.id, nome: profissionais.nome })
        .from(profissionais)
        .where(eq(profissionais.barbeariaId, barbeariaId))
        .orderBy(asc(profissionais.nome), asc(profissionais.id));
      const linhas = await db
        .select({
          id: servicos.id,
          nome: servicos.nome,
          duracaoMinutos: servicos.duracaoMinutos,
          precoCentavos: servicos.precoCentavos,
          comissaoAvulso: servicos.comissaoAvulso,
          comissaoPlano: servicos.comissaoPlano,
        })
        .from(servicos)
        .where(eq(servicos.barbeariaId, barbeariaId))
        .orderBy(asc(servicos.nome), asc(servicos.id));
      const feitos = await db.select().from(vinculos).where(eq(vinculos.barbeariaId, barbeariaId));
      return {
        profissionais: daBarbearia,
        servicos: linhas.map((s) => ({
          ...s,
          profissionais: daBarbearia
            .filter((p) => feitos.some((v) => v.servicoId === s.id && v.profissionalId === p.id))
            .map((p) => p.id),
        })),
      };
    },

    // null se outro pedido gravou o mesmo nome depois da decisao.
    async criarServico(barbeariaId: string, dados: DadosDoServico) {
      try {
        const [criado] = await db
          .insert(servicos)
          .values({ barbeariaId, ...dados })
          .returning({ id: servicos.id });
        return criado!.id;
      } catch (erro) {
        if (violouUnicidade(erro)) return null;
        throw erro;
      }
    },

    // false se a barbearia nao tiver o servico. Os agendamentos ja feitos mantem o preco e
    // o termino.
    async configurarServico(
      barbeariaId: string,
      id: string,
      { profissionais: quemFaz, ...mudancas }: ConfiguracaoDoServico & Partial<DadosDoServico>,
    ) {
      const gravacao = db.transaction(async (tx) => {
        const alterados = await tx
          .update(servicos)
          .set(mudancas)
          .where(and(eq(servicos.barbeariaId, barbeariaId), eq(servicos.id, id)))
          .returning({ id: servicos.id });
        if (alterados.length === 0) return false;
        await tx
          .delete(vinculos)
          .where(and(eq(vinculos.barbeariaId, barbeariaId), eq(vinculos.servicoId, id)));
        if (quemFaz.length > 0) {
          await tx
            .insert(vinculos)
            .values(quemFaz.map((profissionalId) => ({ barbeariaId, profissionalId, servicoId: id })));
        }
        return true;
      });
      return gravacao.catch((erro: unknown) => {
        if (violouUnicidade(erro)) return "nome-repetido" as const;
        throw erro;
      });
    },

    async criarPlano(barbeariaId: string, { servicos: inclusos, ...plano }: PedidoDePlano) {
      return db.transaction(async (tx) => {
        const [criado] = await tx
          .insert(planos)
          .values({ barbeariaId, ...plano })
          .returning({ id: planos.id });
        const planoId = criado!.id;
        await tx
          .insert(servicosDosPlanos)
          .values(inclusos.map((s) => ({ barbeariaId, planoId, ...s })));
        return planoId;
      });
    },

    // false se a barbearia nao tiver o plano.
    async desativarPlano(barbeariaId: string, id: string, desativado: boolean) {
      const alterados = await db
        .update(planos)
        .set({ desativado })
        .where(and(eq(planos.barbeariaId, barbeariaId), eq(planos.id, id)))
        .returning({ id: planos.id });
      return alterados.length > 0;
    },

    // Os planos da barbearia do menor para o maior preco, com os servicos por nome.
    async planos(barbeariaId: string) {
      const doPlano = await db
        .select()
        .from(planos)
        .where(eq(planos.barbeariaId, barbeariaId))
        .orderBy(asc(planos.precoCentavos), asc(planos.nome), asc(planos.id));
      const inclusos = await db
        .select({
          planoId: servicosDosPlanos.planoId,
          servicoId: servicosDosPlanos.servicoId,
          nome: servicos.nome,
          cotaTitular: servicosDosPlanos.cotaTitular,
          cotaDependentes: servicosDosPlanos.cotaDependentes,
        })
        .from(servicosDosPlanos)
        .innerJoin(servicos, eq(servicos.id, servicosDosPlanos.servicoId))
        .where(eq(servicosDosPlanos.barbeariaId, barbeariaId))
        .orderBy(asc(servicos.nome), asc(servicos.id));
      return doPlano.map(({ id, nome, descricao, precoCentavos, desativado }) => ({
        id,
        nome,
        descricao,
        precoCentavos,
        desativado,
        servicos: inclusos
          .filter((s) => s.planoId === id)
          .map(({ servicoId, nome, cotaTitular, cotaDependentes }) => ({
            servicoId,
            nome,
            cotaTitular,
            cotaDependentes,
          })),
      }));
    },

    // Cria a pendente, ligando a conta a ficha do telefone como no autoagendamento (RF-080).
    async criarAssinatura(
      barbeariaId: string,
      planoId: string,
      cliente: { id: string; nome: string; telefone: string },
      decidir: typeof decidirAssinatura<{ nome: string; precoCentavos: number; desativado: boolean }>,
      agora: Date,
    ) {
      return db.transaction(async (tx) => {
        const [plano] = await tx
          .select({
            nome: planos.nome,
            precoCentavos: planos.precoCentavos,
            desativado: planos.desativado,
          })
          .from(planos)
          .where(and(eq(planos.barbeariaId, barbeariaId), eq(planos.id, planoId)));
        if (!plano) return { ok: false as const, erro: "plano-nao-encontrado" as const };

        // A atualizacao trava a ficha, e os pedidos simultaneos do cliente entram em fila.
        const { id: contaDeClienteId, nome, telefone } = cliente;
        const [ficha] = await tx
          .insert(fichasDeClientes)
          .values({ barbeariaId, nome, telefone, contaDeClienteId })
          .onConflictDoUpdate({
            target: [fichasDeClientes.barbeariaId, fichasDeClientes.telefone],
            set: {
              contaDeClienteId: sql`coalesce(${fichasDeClientes.contaDeClienteId}, excluded.conta_de_cliente_id)`,
            },
          })
          .returning({ id: fichasDeClientes.id });
        const fichaId = ficha!.id;

        const anteriores = await tx
          .select({ situacao: assinaturas.situacao, cicloFim: assinaturas.cicloFim })
          .from(assinaturas)
          .where(and(eq(assinaturas.barbeariaId, barbeariaId), eq(assinaturas.fichaId, fichaId)));
        const [{ fuso } = { fuso: "" }] = await tx
          .select({ fuso: barbearias.fuso })
          .from(barbearias)
          .where(eq(barbearias.id, barbeariaId));
        const decisao = decidir(plano, anteriores, { fuso, agora });
        if (!decisao.ok) return decisao;

        const { precoCentavos } = decisao.plano;
        const [criada] = await tx
          .insert(assinaturas)
          .values({ barbeariaId, fichaId, planoId, precoCentavos })
          .returning({ id: assinaturas.id });
        return { ok: true as const, id: criada!.id, ...decisao.plano };
      });
    },

    async carteiraDaBarbearia(barbeariaId: string) {
      const [barbearia] = await db
        .select({ carteira: barbearias.carteiraNoGateway })
        .from(barbearias)
        .where(eq(barbearias.id, barbeariaId));
      return barbearia?.carteira ?? null;
    },

    async guardarCobranca(
      barbeariaId: string,
      id: string,
      { referencia, urlDePagamento }: { referencia: string; urlDePagamento: string },
    ) {
      await db
        .update(assinaturas)
        .set({ referenciaNoGateway: referencia, urlDePagamento })
        .where(and(eq(assinaturas.barbeariaId, barbeariaId), eq(assinaturas.id, id)));
    },

    async descartarAssinatura(barbeariaId: string, id: string) {
      await db
        .delete(assinaturas)
        .where(and(eq(assinaturas.barbeariaId, barbeariaId), eq(assinaturas.id, id)));
    },

    async assinaturaDoCliente(barbeariaId: string, telefone: string, id: string) {
      const [linha] = await db
        .select({ id: assinaturas.id })
        .from(assinaturas)
        .innerJoin(fichasDeClientes, eq(fichasDeClientes.id, assinaturas.fichaId))
        .where(
          and(
            eq(assinaturas.barbeariaId, barbeariaId),
            eq(assinaturas.id, id),
            eq(fichasDeClientes.telefone, telefone),
          ),
        );
      return Boolean(linha);
    },

    // O aviso do gateway chega sem barbearia: a referencia e unica no sistema todo.
    async assinaturaDaReferencia(referencia: string) {
      const [linha] = await db
        .select({ barbeariaId: assinaturas.barbeariaId, id: assinaturas.id })
        .from(assinaturas)
        .where(eq(assinaturas.referenciaNoGateway, referencia));
      return linha ?? null;
    },

    async cancelarSemPagamento(barbeariaId: string, agora: Date) {
      await db.transaction((tx) => cancelarVencidos(tx, barbeariaId, agora));
    },

    // A decisao e tomada com a assinatura relida sob a trava.
    async mudarAssinatura(
      barbeariaId: string,
      id: string,
      decidir: (
        atual: Parameters<typeof aplicarPagamento>[0],
      ) => ReturnType<typeof aplicarPagamento> | ReturnType<typeof aoEncerrarCobranca>,
      agora: Date,
    ) {
      const esta = and(eq(assinaturas.barbeariaId, barbeariaId), eq(assinaturas.id, id));
      await db.transaction(async (tx) => {
        const [atual] = await tx.select().from(assinaturas).where(esta).for("update");
        const mudanca = atual && decidir(atual);
        if (!mudanca) return;
        // O que venceu antes deste aviso nao e salvo por uma confirmacao atrasada.
        await cancelarVencidos(tx, barbeariaId, agora, id);
        const atraso = mudanca.situacao === "em-atraso" ? { emAtrasoDesde: agora } : {};
        await tx.update(assinaturas).set({ ...mudanca, ...atraso }).where(esta);
        // A confirmacao traz o ciclo que foi pago (RD-025).
        if ("cicloInicio" in mudanca && mudanca.cicloInicio) {
          await tx
            .insert(pagamentosDeAssinaturas)
            .values({
              barbeariaId,
              assinaturaId: id,
              valorCentavos: atual.precoCentavos,
              cicloInicio: mudanca.cicloInicio,
            })
            .onConflictDoNothing();
        }
        // Com o aviso em cima da hora, o cancelamento e imediato.
        await cancelarVencidos(tx, barbeariaId, agora, id);
      });
    },

    // false se nao estiver pendente. A trava impede que um pagamento chegue no meio.
    async abandonarAssinatura(
      barbeariaId: string,
      id: string,
      cancelarNoGateway: (referencia: string) => Promise<void>,
    ) {
      const esta = and(eq(assinaturas.barbeariaId, barbeariaId), eq(assinaturas.id, id));
      return db.transaction(async (tx) => {
        const [atual] = await tx.select().from(assinaturas).where(esta).for("update");
        if (atual?.situacao !== "pendente") return false;
        if (atual.referenciaNoGateway) await cancelarNoGateway(atual.referenciaNoGateway);
        await tx.update(assinaturas).set({ situacao: "cancelada" }).where(esta);
        return true;
      });
    },

    // A assinatura vigente do telefone, com o que cairia se fosse cancelada (RF-087).
    async assinaturaEmAndamento(barbeariaId: string, telefone: string, agora: Date) {
      return db.transaction(async (tx) => {
        const [ficha] = await tx
          .select({ id: fichasDeClientes.id })
          .from(fichasDeClientes)
          .where(
            and(
              eq(fichasDeClientes.barbeariaId, barbeariaId),
              eq(fichasDeClientes.telefone, telefone),
            ),
          );
        const atual = ficha && (await assinaturaVigente(tx, barbeariaId, ficha.id, agora));
        if (!atual) return null;
        const [linha] = await tx
          .select({
            id: assinaturas.id,
            planoId: assinaturas.planoId,
            plano: planos.nome,
            precoCentavos: assinaturas.precoCentavos,
            situacao: assinaturas.situacao,
            urlDePagamento: assinaturas.urlDePagamento,
            cicloFim: assinaturas.cicloFim,
          })
          .from(assinaturas)
          .innerJoin(planos, eq(planos.id, assinaturas.planoId))
          .where(and(eq(assinaturas.barbeariaId, barbeariaId), eq(assinaturas.id, atual.id)));
        const caem = decidirCancelamento(atual).ok
          ? await agendamentosQueCaem(tx, barbeariaId, atual, agora)
          : [];
        const aoCancelar = caem.map(({ inicio, fuso, servico, profissional, dependente }) => ({
          inicio,
          fuso,
          servico,
          profissional,
          dependente,
        }));
        return { ...linha!, aoCancelar };
      });
    },

    // Quem assina os planos da barbearia, com o preco que cada um paga (RF-088).
    async assinantes(barbeariaId: string, agora: Date) {
      const linhas = await db
        .select({
          id: assinaturas.id,
          nome: fichasDeClientes.nome,
          telefone: fichasDeClientes.telefone,
          plano: planos.nome,
          precoCentavos: assinaturas.precoCentavos,
          situacao: assinaturas.situacao,
          cicloFim: assinaturas.cicloFim,
          fuso: barbearias.fuso,
        })
        .from(assinaturas)
        .innerJoin(barbearias, eq(barbearias.id, assinaturas.barbeariaId))
        .innerJoin(fichasDeClientes, eq(fichasDeClientes.id, assinaturas.fichaId))
        .innerJoin(planos, eq(planos.id, assinaturas.planoId))
        .where(eq(assinaturas.barbeariaId, barbeariaId))
        .orderBy(asc(fichasDeClientes.nome), asc(assinaturas.id));
      return linhas.flatMap(({ fuso, ...a }) => (eAssinante(a, { fuso, agora }) ? [a] : []));
    },

    // As cobrancas param no gateway antes de gravar; se ele recusar, nada muda (RF-087).
    async cancelarAssinatura(
      barbeariaId: string,
      id: string,
      agora: Date,
      encerrarNoGateway: (referencia: string) => Promise<void>,
    ) {
      const esta = and(eq(assinaturas.barbeariaId, barbeariaId), eq(assinaturas.id, id));
      return db.transaction(async (tx) => {
        const [alvo] = await tx.select({ fichaId: assinaturas.fichaId }).from(assinaturas).where(esta);
        // A mesma trava do agendamento: nada novo entra pelo plano durante o cancelamento.
        await travarCadastro(tx, barbeariaId, alvo!.fichaId);
        await cancelarVencidos(tx, barbeariaId, agora, id);
        const [atual] = await tx.select().from(assinaturas).where(esta).for("update");
        const decisao = decidirCancelamento(atual!);
        if (!decisao.ok) return decisao;

        const caem = await agendamentosQueCaem(tx, barbeariaId, atual!, agora);
        if (atual!.referenciaNoGateway) await encerrarNoGateway(atual!.referenciaNoGateway);
        // Fora do atraso, um aviso antigo ja resolvido nao marca nada como nao pago.
        const emAtrasoDesde = atual!.situacao === "em-atraso" ? atual!.emAtrasoDesde : null;
        await tx.update(assinaturas).set({ situacao: "cancelada", emAtrasoDesde }).where(esta);
        if (caem.length > 0) {
          await tx
            .update(agendamentos)
            .set({ situacao: "cancelado", canceladoPor: "fim-da-assinatura", situacaoAlteradaEm: agora })
            .where(
              and(
                eq(agendamentos.barbeariaId, barbeariaId),
                inArray(agendamentos.id, caem.map((a) => a.id)),
              ),
            );
        }
        return decisao;
      });
    },

    // Os barbeiros da barbearia, por nome, com os periodos de trabalho.
    async barbeiros(barbeariaId: string) {
      const todos = await db
        .select({ id: profissionais.id, nome: profissionais.nome, foto: profissionais.foto })
        .from(profissionais)
        .where(eq(profissionais.barbeariaId, barbeariaId))
        .orderBy(asc(profissionais.nome), asc(profissionais.id));
      const periodos = await db
        .select()
        .from(expedientes)
        .where(eq(expedientes.barbeariaId, barbeariaId));
      const acessos = await db
        .select({ profissionalId: acessosDaEquipe.profissionalId })
        .from(acessosDaEquipe)
        .where(eq(acessosDaEquipe.barbeariaId, barbeariaId));
      const convites = await db
        .select()
        .from(convitesDeBarbeiros)
        .where(eq(convitesDeBarbeiros.barbeariaId, barbeariaId));
      return todos.map((p) => ({
        ...p,
        periodos: periodos.filter((e) => e.profissionalId === p.id),
        temAcesso: acessos.some((a) => a.profissionalId === p.id),
        convite: convites.find((c) => c.profissionalId === p.id)?.email ?? null,
      }));
    },

    // Grava ou, com null, remove a foto. false quando o barbeiro nao e da barbearia.
    async salvarFoto(barbeariaId: string, profissionalId: string, foto: string | null) {
      const gravados = await db
        .update(profissionais)
        .set({ foto })
        .where(
          and(eq(profissionais.barbeariaId, barbeariaId), eq(profissionais.id, profissionalId)),
        )
        .returning({ id: profissionais.id });
      return gravados.length > 0;
    },

    // Registra ou troca o e-mail convidado do barbeiro. A decisao e tomada com a barbearia
    // travada; entre barbearias, a restricao unica segura o e-mail repetido.
    async convidar(
      barbeariaId: string,
      profissionalId: string,
      email: string,
      decidir: (fatos: { jaUsado: boolean; temAcesso: boolean }) => ReturnType<typeof decidirConvite>,
    ) {
      const gravacao = db.transaction(async (tx) => {
        await tx
          .select({ id: barbearias.id })
          .from(barbearias)
          .where(eq(barbearias.id, barbeariaId))
          .for("no key update");
        const [profissional] = await tx
          .select({ id: profissionais.id })
          .from(profissionais)
          .where(and(eq(profissionais.barbeariaId, barbeariaId), eq(profissionais.id, profissionalId)));
        if (!profissional) return { ok: false as const, erro: "profissional-nao-encontrado" as const };

        const procurado = email.trim().toLowerCase();
        const doBarbeiro = eq(convitesDeBarbeiros.profissionalId, profissionalId);
        const usos = [
          await tx.$count(contasDeClientes, sql`lower(${contasDeClientes.email}) = ${procurado}`),
          await tx.$count(acessosDaEquipe, sql`lower(${acessosDaEquipe.email}) = ${procurado}`),
          await tx.$count(
            convitesDeBarbeiros,
            and(eq(convitesDeBarbeiros.email, procurado), sql`not (${doBarbeiro})`),
          ),
          await contasNoLogin(tx, procurado),
        ];
        const acessos = await tx.$count(
          acessosDaEquipe,
          eq(acessosDaEquipe.profissionalId, profissionalId),
        );
        const decisao = decidir({ jaUsado: usos.some((n) => n > 0), temAcesso: acessos > 0 });
        if (!decisao.ok) return decisao;
        await tx
          .insert(convitesDeBarbeiros)
          .values({ barbeariaId, profissionalId, email: decisao.email })
          .onConflictDoUpdate({
            target: [convitesDeBarbeiros.barbeariaId, convitesDeBarbeiros.profissionalId],
            set: { email: decisao.email },
          });
        return decisao;
      });
      return gravacao.catch((erro: unknown) => {
        if (violouUnicidade(erro)) return { ok: false as const, erro: "email-ja-usado" as const };
        throw erro;
      });
    },

    async cancelarConvite(barbeariaId: string, profissionalId: string) {
      await db
        .delete(convitesDeBarbeiros)
        .where(
          and(
            eq(convitesDeBarbeiros.barbeariaId, barbeariaId),
            eq(convitesDeBarbeiros.profissionalId, profissionalId),
          ),
        );
    },

    // O convite pendente do e-mail (em minusculas), com o nome do barbeiro.
    async conviteDoEmail(email: string) {
      const [linha] = await db
        .select({ nome: profissionais.nome })
        .from(convitesDeBarbeiros)
        .innerJoin(profissionais, eq(profissionais.id, convitesDeBarbeiros.profissionalId))
        .where(eq(convitesDeBarbeiros.email, email));
      return linha ?? null;
    },

    // O e-mail da subconta da barbearia, ou null se ainda nao ha (RD-027).
    async contaDoBalcao(barbeariaId: string) {
      const [linha] = await db
        .select({ email: acessosDaEquipe.email })
        .from(acessosDaEquipe)
        .where(and(eq(acessosDaEquipe.barbeariaId, barbeariaId), eq(acessosDaEquipe.perfil, "subconta")));
      return linha?.email ?? null;
    },

    // Gera a unica subconta da barbearia. `cadastrar` cria a conta no login com o e-mail
    // escolhido e devolve o id dela, ou null se o login falhar; so entao o acesso e liberado.
    // A barbearia fica travada ate o fim, que inclui essa chamada (limitada a 10 s): dois
    // pedidos simultaneos nao geram duas contas.
    async gerarContaDoBalcao(
      barbeariaId: string,
      cadastrar: (email: string) => Promise<string | null>,
    ) {
      return db.transaction(async (tx) => {
        const [barbearia] = await tx
          .select({ nome: barbearias.nome })
          .from(barbearias)
          .where(eq(barbearias.id, barbeariaId))
          .for("no key update");
        // O acesso da conta que pediu garante a barbearia.
        const { nome } = barbearia!;
        const decisao = decidirGeracao({
          temSubconta:
            (await tx.$count(
              acessosDaEquipe,
              and(eq(acessosDaEquipe.barbeariaId, barbeariaId), eq(acessosDaEquipe.perfil, "subconta")),
            )) > 0,
        });
        if (!decisao.ok) return decisao;

        const email = escolherEmail(nome, await emailsComPrefixo(tx, prefixoDoBalcao(nome)));
        const contaId = await cadastrar(email);
        if (!contaId) return { ok: false as const, erro: "login-indisponivel" as const };
        await tx
          .insert(acessosDaEquipe)
          .values({ contaId, email, barbeariaId, perfil: "subconta", profissionalId: null });
        return { ok: true as const, email };
      });
    },

    // Consome o convite e libera a conta nova. false se ele foi cancelado ou trocado.
    async aceitarConvite(email: string, contaId: string) {
      return db.transaction(async (tx) => {
        const [convite] = await tx
          .delete(convitesDeBarbeiros)
          .where(eq(convitesDeBarbeiros.email, email))
          .returning();
        if (!convite) return false;
        const { barbeariaId, profissionalId } = convite;
        await tx
          .insert(acessosDaEquipe)
          .values({ contaId, email, barbeariaId, profissionalId, perfil: "barbeiro" });
        return true;
      });
    },

    // Cria (id null) ou edita um barbeiro e troca a escala. A decisao e tomada com a
    // barbearia travada, para pedidos simultaneos nao repetirem o nome. Os agendamentos
    // ja marcados nao mudam.
    async salvarBarbeiro(
      barbeariaId: string,
      id: string | null,
      decidir: (outrosNomes: string[]) => ReturnType<typeof lerBarbeiro>,
    ) {
      return db.transaction(async (tx) => {
        await tx
          .select({ id: barbearias.id })
          .from(barbearias)
          .where(eq(barbearias.id, barbeariaId))
          .for("no key update");
        const todos = await tx
          .select({ id: profissionais.id, nome: profissionais.nome })
          .from(profissionais)
          .where(eq(profissionais.barbeariaId, barbeariaId));
        if (id && !todos.some((p) => p.id === id)) {
          return { ok: false as const, erro: "profissional-nao-encontrado" as const };
        }
        const decisao = decidir(todos.filter((p) => p.id !== id).map((p) => p.nome));
        if (!decisao.ok) return decisao;
        const { nome, periodos } = decisao.barbeiro;

        let profissionalId = id;
        if (profissionalId) {
          await tx.update(profissionais).set({ nome }).where(eq(profissionais.id, profissionalId));
          await tx.delete(expedientes).where(eq(expedientes.profissionalId, profissionalId));
        } else {
          const [criado] = await tx
            .insert(profissionais)
            .values({ barbeariaId, nome })
            .returning({ id: profissionais.id });
          profissionalId = criado!.id;
        }
        if (periodos.length > 0) {
          await tx
            .insert(expedientes)
            .values(periodos.map((p) => ({ barbeariaId, profissionalId, ...p })));
        }
        return { ok: true as const, id: profissionalId };
      });
    },

    // Quem realiza o servico.
    async profissionaisDoServico(barbeariaId: string, servicoId: string) {
      return db
        .select({ id: profissionais.id, nome: profissionais.nome })
        .from(vinculos)
        .innerJoin(profissionais, eq(profissionais.id, vinculos.profissionalId))
        .where(and(eq(vinculos.barbeariaId, barbeariaId), eq(vinculos.servicoId, servicoId)));
    },

    // Os agendamentos perto de um instante, para a contagem do mes dele (RF-028).
    async agendamentosAoRedor(barbeariaId: string, instante: Date) {
      const mes = 32 * 86_400_000;
      return db
        .select({
          profissionalId: agendamentos.profissionalId,
          inicio: agendamentos.inicio,
          situacao: agendamentos.situacao,
        })
        .from(agendamentos)
        .where(
          and(
            eq(agendamentos.barbeariaId, barbeariaId),
            gt(agendamentos.inicio, new Date(instante.getTime() - mes)),
            lte(agendamentos.inicio, new Date(instante.getTime() + mes)),
          ),
        );
    },

    // Como o sem preferencia escolhe, e quem e o destaque.
    async semPreferencia(barbeariaId: string) {
      const [linha] = await db
        .select({
          criterio: barbearias.criterioSemPreferencia,
          priorizarDestaque: barbearias.priorizarDestaque,
          destaqueId: barbearias.destaqueId,
        })
        .from(barbearias)
        .where(eq(barbearias.id, barbeariaId));
      return linha!;
    },

    // O que nao vem no pedido fica como esta.
    async definirSemPreferencia(
      barbeariaId: string,
      mudancas: { criterio?: Criterio; priorizarDestaque?: boolean; destaqueId?: string | null },
    ) {
      const { criterio: criterioSemPreferencia, ...resto } = mudancas;
      await db
        .update(barbearias)
        .set({ criterioSemPreferencia, ...resto })
        .where(eq(barbearias.id, barbeariaId));
    },

    // Sem profissional, devolve so o servico.
    async servicoEVinculo(barbeariaId: string, servicoId: string, profissionalId: string | null) {
      const [linha] = await db
        .select({
          duracaoMinutos: servicos.duracaoMinutos,
          precoCentavos: servicos.precoCentavos,
          vinculado: vinculos.profissionalId,
        })
        .from(servicos)
        .leftJoin(
          vinculos,
          and(
            eq(vinculos.servicoId, servicos.id),
            profissionalId ? eq(vinculos.profissionalId, profissionalId) : sql`false`,
          ),
        )
        .where(and(eq(servicos.barbeariaId, barbeariaId), eq(servicos.id, servicoId)));

      return {
        servico: linha
          ? { duracaoMinutos: linha.duracaoMinutos, precoCentavos: linha.precoCentavos }
          : null,
        profissionalRealizaServico: Boolean(linha?.vinculado),
      };
    },

    // As recusas cobrem o que outro pedido gravou depois da decisao.
    async salvar(
      barbeariaId: string,
      ids: { servicoId: string; profissionalId: string },
      { agendamento, cliente }: AgendamentoAceito,
      // No autoagendamento, a conta se liga ao cadastro do telefone, se ainda nao ligado (RF-075).
      contaDeClienteId: string | null,
      agora: Date,
    ) {
      const gravacao = db.transaction(async (tx) => {
        await travarProfissional(tx, barbeariaId, ids.profissionalId);

        let fichaId: string | null = null;
        let assinaturaId: string | null = null;
        if (cliente) {
          // Se o telefone ja existir, inclusive por um pedido simultaneo, o nome e mantido.
          const [cadastro] = await tx
            .insert(fichasDeClientes)
            .values({ barbeariaId, ...cliente, contaDeClienteId })
            .onConflictDoUpdate({
              target: [fichasDeClientes.barbeariaId, fichasDeClientes.telefone],
              set: {
                telefone: cliente.telefone,
                contaDeClienteId: sql`coalesce(${fichasDeClientes.contaDeClienteId}, excluded.conta_de_cliente_id)`,
              },
            })
            .returning({ id: fichasDeClientes.id });
          fichaId = cadastro!.id;

          await travarCadastro(tx, barbeariaId, fichaId);
          const nova = { ...agendamento, titular: agendamento.nomeDoAtendido === null };
          const doCadastro = eq(agendamentos.fichaId, fichaId);
          const outras = await reservas(tx, barbeariaId, doCadastro, nova.inicio);
          const recusa = recusaDoCadastro(nova, outras);
          if (recusa) return { ok: false as const, erro: recusa };
          const uso = { ...nova, servicoId: ids.servicoId };
          assinaturaId = await assinaturaUsada(tx, barbeariaId, fichaId, uso, agora);
        }
        const [salvo] = await tx
          .insert(agendamentos)
          .values({ barbeariaId, fichaId, assinaturaId, ...ids, ...agendamento })
          .returning({ id: agendamentos.id });
        return { ok: true as const, id: salvo!.id, peloPlano: assinaturaId !== null };
      });

      return gravacao.catch((erro: unknown) => {
        if (violouExclusao(erro)) return { ok: false as const, erro: "horario-ocupado" as const };
        throw erro;
      });
    },

    // Como sairia um agendamento do cadastro do telefone. Nada e gravado.
    async previsaoDoPlano(barbeariaId: string, telefone: string, novo: UsoDoPlano, agora: Date) {
      return db.transaction(async (tx) => {
        const plano = await planoDoTelefone(tx, barbeariaId, telefone, agora);
        return plano && preverUso(novo, plano.fatos);
      });
    },

    // O saldo do cadastro do telefone, com os nomes do plano e dos servicos.
    async saldoDoPlano(barbeariaId: string, telefone: string, agora: Date) {
      return db.transaction(async (tx) => {
        const plano = await planoDoTelefone(tx, barbeariaId, telefone, agora);
        const saldo = plano && saldoDoCiclo(plano.fatos);
        if (!plano || !saldo) return null;
        const doPlano = and(eq(planos.barbeariaId, barbeariaId), eq(planos.id, plano.planoId));
        const [{ nome } = { nome: "" }] = await tx
          .select({ nome: planos.nome })
          .from(planos)
          .where(doPlano);
        if (saldo.emAtraso) return { plano: nome, ...saldo };
        const nomes = await tx
          .select({ id: servicos.id, nome: servicos.nome })
          .from(servicos)
          .where(eq(servicos.barbeariaId, barbeariaId))
          .orderBy(asc(servicos.nome));
        const inclusos = nomes.flatMap(({ id, nome: servico }) =>
          saldo.servicos
            .filter((s) => s.servicoId === id)
            .map(({ titular, dependentes }) => ({ servico, titular, dependentes })),
        );
        return { plano: nome, ...saldo, servicos: inclusos };
      });
    },

    // A decisao e tomada com o agendamento relido sob as travas.
    async alterarSituacao(
      barbeariaId: string,
      id: string,
      decidir: (atual: Registro) => DecisaoDeSituacao,
      // Se informado, o agendamento de outro profissional nao e encontrado.
      profissionalId?: string,
      // Quem altera; vale para o cancelamento (RF-059).
      origem: "barbearia" | "cliente" = "barbearia",
    ) {
      const doAgendamento = and(
        eq(agendamentos.barbeariaId, barbeariaId),
        eq(agendamentos.id, id),
        profissionalId ? eq(agendamentos.profissionalId, profissionalId) : undefined,
      );
      const gravacao = db.transaction(async (tx) => {
        const [alvo] = await tx
          .select({
            profissionalId: agendamentos.profissionalId,
            fichaId: agendamentos.fichaId,
            nomeDoAtendido: agendamentos.nomeDoAtendido,
            servicoId: agendamentos.servicoId,
            assinaturaId: agendamentos.assinaturaId,
          })
          .from(agendamentos)
          .where(doAgendamento);
        if (!alvo) return "agendamento-nao-encontrado" as const;

        await travarProfissional(tx, barbeariaId, alvo.profissionalId);
        if (alvo.fichaId) await travarCadastro(tx, barbeariaId, alvo.fichaId);
        const [atual] = await tx.select(registro).from(agendamentos).where(doAgendamento).for("update");
        const decisao = decidir(atual!);
        if (!decisao.ok) return decisao.erro;

        const { situacao, situacaoAlteradaEm, terminadoEm } = decisao;
        if (alvo.fichaId) {
          const doCadastro = eq(agendamentos.fichaId, alvo.fichaId);
          const outras = await reservas(tx, barbeariaId, doCadastro, atual!.inicio, id);
          const depois = { ...atual!, situacao, situacaoAlteradaEm, terminadoEm };
          const titular = alvo.nomeDoAtendido === null;
          const recusa = recusaDaMudanca(atual!, depois, titular, outras);
          if (recusa) return recusa;
        }
        if (alvo.assinaturaId) {
          const daMarca = eq(assinaturas.id, alvo.assinaturaId);
          const plano = await fatosDoPlano(tx, barbeariaId, daMarca);
          const titular = alvo.nomeDoAtendido === null;
          const uso = { servicoId: alvo.servicoId, inicio: atual!.inicio, titular };
          // A chave estrangeira garante a assinatura.
          const recusa = recusaDoPlano(atual!.situacao, situacao, uso, plano!.fatos);
          if (recusa) return recusa;
        }
        await tx
          .update(agendamentos)
          .set({
            situacao,
            situacaoAlteradaEm,
            terminadoEm,
            canceladoPor: situacao === "cancelado" ? origem : null,
          })
          .where(doAgendamento);
        return "alterado" as const;
      });

      return gravacao.catch((erro: unknown) => {
        if (violouExclusao(erro)) return "horario-ocupado" as const;
        throw erro;
      });
    },

    // data e um dia ("AAAA-MM-DD") no fuso da barbearia.
    async doDia(barbeariaId: string, data: string, profissionalId?: string) {
      const linhas = await consultarAgendamentos(
        and(
          eq(agendamentos.barbeariaId, barbeariaId),
          sql`(${agendamentos.inicio} at time zone ${barbearias.fuso})::date = ${data}::date`,
          profissionalId ? eq(agendamentos.profissionalId, profissionalId) : undefined,
        ),
        [asc(agendamentos.inicio), asc(agendamentos.id)],
      );
      return linhas.map(paraLeitura);
    },

    // Os atendimentos concluidos entre dois dias, no fuso da barbearia, com as
    // porcentagens atuais do servico (RD-024).
    async atendimentos(
      barbeariaId: string,
      de: string,
      ate: string,
      agora: Date,
      profissionalId?: string,
    ) {
      const dia = sql`(${agendamentos.inicio} at time zone ${barbearias.fuso})::date`;
      const linhas = await db
        .select({
          agendamento: agendamentos,
          profissional: profissionais.nome,
          comissaoAvulso: servicos.comissaoAvulso,
          comissaoPlano: servicos.comissaoPlano,
          // O dia no fuso da barbearia, para o valor por dia (RD-028).
          dia: sql<string>`to_char(${dia}, 'YYYY-MM-DD')`,
        })
        .from(agendamentos)
        .innerJoin(barbearias, eq(barbearias.id, agendamentos.barbeariaId))
        .innerJoin(servicos, eq(servicos.id, agendamentos.servicoId))
        .innerJoin(profissionais, eq(profissionais.id, agendamentos.profissionalId))
        .where(
          and(
            eq(agendamentos.barbeariaId, barbeariaId),
            sql`${dia} between ${de}::date and ${ate}::date`,
            profissionalId ? eq(agendamentos.profissionalId, profissionalId) : undefined,
          ),
        );
      return linhas
        .filter(({ agendamento }) => situacaoAtual(agendamento, agora) === "concluido")
        .map(({ agendamento: a, ...resto }) => ({
          ...resto,
          profissionalId: a.profissionalId,
          precoCentavos: a.precoCentavos,
          peloPlano: a.assinaturaId !== null,
        }));
    },

    // O que o financeiro soma alem dos concluidos: pagamentos, assinaturas e os avulsos
    // do periodo ainda por concluir (RD-025).
    async dadosDoFinanceiro(barbeariaId: string, de: string, ate: string, agora: Date) {
      const pagamentos = await db
        .select({
          valorCentavos: pagamentosDeAssinaturas.valorCentavos,
          cicloInicio: pagamentosDeAssinaturas.cicloInicio,
        })
        .from(pagamentosDeAssinaturas)
        .where(eq(pagamentosDeAssinaturas.barbeariaId, barbeariaId));
      const todas = await db
        .select({
          situacao: assinaturas.situacao,
          precoCentavos: assinaturas.precoCentavos,
          cicloFim: assinaturas.cicloFim,
        })
        .from(assinaturas)
        .where(eq(assinaturas.barbeariaId, barbeariaId));
      const dia = sql`(${agendamentos.inicio} at time zone ${barbearias.fuso})::date`;
      const marcados = await db
        .select({ agendamento: agendamentos })
        .from(agendamentos)
        .innerJoin(barbearias, eq(barbearias.id, agendamentos.barbeariaId))
        .where(
          and(
            eq(agendamentos.barbeariaId, barbeariaId),
            isNull(agendamentos.assinaturaId),
            sql`${dia} between ${de}::date and ${ate}::date`,
          ),
        );
      const avulsosMarcados = marcados
        .filter(({ agendamento }) => situacaoAtual(agendamento, agora) === "agendado")
        .map(({ agendamento }) => agendamento.precoCentavos);
      return { pagamentos, assinaturas: todas, avulsosMarcados };
    },

    // O que ja tem resultado: alterado pela barbearia ou terminado (RD-015).
    // Todos os agendamentos do cadastro com o telefone, inclusive de dependentes (RF-056).
    async agendamentosDoTelefone(barbeariaId: string, telefone: string) {
      const linhas = await consultarAgendamentos(
        and(eq(agendamentos.barbeariaId, barbeariaId), eq(fichasDeClientes.telefone, telefone)),
        [asc(agendamentos.inicio), asc(agendamentos.id)],
      );
      return linhas.map(paraLeitura);
    },

    async historico(barbeariaId: string, telefone: string, agora: Date) {
      const linhas = await consultarAgendamentos(
        and(
          eq(agendamentos.barbeariaId, barbeariaId),
          eq(fichasDeClientes.telefone, telefone),
          or(ne(agendamentos.situacao, "agendado"), lte(agendamentos.fim, agora)),
        ),
        [desc(agendamentos.inicio), desc(agendamentos.id)],
      );
      return linhas.map(paraLeitura);
    },
  };
}

export type Repositorio = ReturnType<typeof criarRepositorio>;
