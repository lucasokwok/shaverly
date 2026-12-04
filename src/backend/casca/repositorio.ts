import { and, asc, desc, eq, gt, lte, ne, or, sql, type SQL } from "drizzle-orm";
import type { DecisaoDeAgendamento } from "../nucleo/agendamento.js";
import type { Acesso } from "../nucleo/permissao.js";
import { recusaDaMudanca, recusaDoCadastro } from "../nucleo/reservas.js";
import {
  intervaloOcupado,
  type DecisaoDeSituacao,
  type Registro,
} from "../nucleo/situacao.js";
import type { Banco } from "./banco.js";
import {
  agendamentos,
  barbearias,
  cadastrosDeClientes,
  contasDeClientes,
  expedientes,
  liberacoesDeAcesso,
  profissionais,
  servicos,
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
function travarCadastro(tx: Transacao, barbeariaId: string, cadastroId: string) {
  return tx
    .select({ id: cadastrosDeClientes.id })
    .from(cadastrosDeClientes)
    .where(
      and(eq(cadastrosDeClientes.barbeariaId, barbeariaId), eq(cadastrosDeClientes.id, cadastroId)),
    )
    .for("no key update");
}

const registro = {
  inicio: agendamentos.inicio,
  fim: agendamentos.fim,
  situacao: agendamentos.situacao,
  situacaoAlteradaEm: agendamentos.situacaoAlteradaEm,
  terminadoEm: agendamentos.terminadoEm,
};

type Linha = {
  agendamento: typeof agendamentos.$inferSelect;
  cadastro: typeof cadastrosDeClientes.$inferSelect | null;
  servico: string;
  profissional: string;
  fuso: string;
};

function paraLeitura({ agendamento: a, cadastro, servico, profissional, fuso }: Linha) {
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
    .innerJoin(cadastrosDeClientes, eq(cadastrosDeClientes.id, agendamentos.cadastroId))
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

export type Liberacao = Acesso & { contaId: string; email: string };

// Toda consulta recebe a barbearia e filtra por ela (RD-005). A excecao e a liberacao
// de acesso, que e o que informa a barbearia de uma conta.
export function criarRepositorio({ db }: Banco) {
  // Agendamentos da barbearia com os nomes usados na agenda e no historico.
  function consultarAgendamentos(condicao: SQL | undefined, ordem: SQL[]) {
    return db
      .select({
        agendamento: agendamentos,
        cadastro: cadastrosDeClientes,
        servico: servicos.nome,
        profissional: profissionais.nome,
        fuso: barbearias.fuso,
      })
      .from(agendamentos)
      .innerJoin(barbearias, eq(barbearias.id, agendamentos.barbeariaId))
      .innerJoin(servicos, eq(servicos.id, agendamentos.servicoId))
      .innerJoin(profissionais, eq(profissionais.id, agendamentos.profissionalId))
      .leftJoin(cadastrosDeClientes, eq(cadastrosDeClientes.id, agendamentos.cadastroId))
      .where(condicao)
      .orderBy(...ordem);
  }

  async function nomeDoCadastro(barbeariaId: string, telefone: string) {
    const [cadastro] = await db
      .select({ nome: cadastrosDeClientes.nome })
      .from(cadastrosDeClientes)
      .where(
        and(
          eq(cadastrosDeClientes.barbeariaId, barbeariaId),
          eq(cadastrosDeClientes.telefone, telefone),
        ),
      );
    return cadastro?.nome ?? null;
  }

  return {
    nomeDoCadastro,

    async acessoDaConta(contaId: string) {
      const [linha] = await db
        .select({
          barbeariaId: liberacoesDeAcesso.barbeariaId,
          perfil: liberacoesDeAcesso.perfil,
          profissionalId: liberacoesDeAcesso.profissionalId,
        })
        .from(liberacoesDeAcesso)
        .where(eq(liberacoesDeAcesso.contaId, contaId));
      // O banco garante o profissional do barbeiro.
      return (linha as Acesso | undefined) ?? null;
    },

    async clienteDaConta(contaId: string) {
      const [linha] = await db
        .select({
          id: contasDeClientes.id,
          nome: contasDeClientes.nome,
          telefone: contasDeClientes.telefone,
        })
        .from(contasDeClientes)
        .where(eq(contasDeClientes.contaId, contaId));
      return linha ?? null;
    },

    // E-mail ja usado por cliente ou pela equipe, ou telefone ja usado por cliente (RF-072).
    // O e-mail chega em minusculas e e comparado sem maiusculas.
    async emailOuTelefoneEmUso({ email, telefone }: { email: string; telefone: string }) {
      const resultado = await db.execute<{ em_uso: boolean }>(sql`
        select exists (
          select 1 from ${contasDeClientes}
          where lower(${contasDeClientes.email}) = ${email} or ${contasDeClientes.telefone} = ${telefone}
          union all
          select 1 from ${liberacoesDeAcesso} where lower(${liberacoesDeAcesso.email}) = ${email}
        ) as em_uso`);
      return resultado.rows[0]?.em_uso === true;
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
          .delete(liberacoesDeAcesso)
          .where(
            or(
              eq(liberacoesDeAcesso.contaId, liberacao.contaId),
              eq(liberacoesDeAcesso.email, liberacao.email),
            ),
          );
        await tx.insert(liberacoesDeAcesso).values(liberacao);
      });
    },

    async retirarLiberacao(email: string) {
      const retiradas = await db
        .delete(liberacoesDeAcesso)
        .where(eq(liberacoesDeAcesso.email, email))
        .returning({ contaId: liberacoesDeAcesso.contaId });
      return retiradas.length > 0;
    },

    reservasDoTelefone(barbeariaId: string, telefone: string, desde: Date) {
      return reservas(db, barbeariaId, eq(cadastrosDeClientes.telefone, telefone), desde);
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

    async servicoEVinculo(barbeariaId: string, servicoId: string, profissionalId: string) {
      const [linha] = await db
        .select({
          duracaoMinutos: servicos.duracaoMinutos,
          precoCentavos: servicos.precoCentavos,
          vinculado: vinculos.profissionalId,
        })
        .from(servicos)
        .leftJoin(
          vinculos,
          and(eq(vinculos.servicoId, servicos.id), eq(vinculos.profissionalId, profissionalId)),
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
      contaDeClienteId: string | null = null,
    ) {
      const gravacao = db.transaction(async (tx) => {
        await travarProfissional(tx, barbeariaId, ids.profissionalId);

        let cadastroId: string | null = null;
        if (cliente) {
          // Se o telefone ja existir, inclusive por um pedido simultaneo, o nome e mantido.
          const [cadastro] = await tx
            .insert(cadastrosDeClientes)
            .values({ barbeariaId, ...cliente, contaDeClienteId })
            .onConflictDoUpdate({
              target: [cadastrosDeClientes.barbeariaId, cadastrosDeClientes.telefone],
              set: {
                telefone: cliente.telefone,
                contaDeClienteId: sql`coalesce(${cadastrosDeClientes.contaDeClienteId}, excluded.conta_de_cliente_id)`,
              },
            })
            .returning({ id: cadastrosDeClientes.id });
          cadastroId = cadastro!.id;

          await travarCadastro(tx, barbeariaId, cadastroId);
          const nova = { ...agendamento, titular: agendamento.nomeDoAtendido === null };
          const doCadastro = eq(agendamentos.cadastroId, cadastroId);
          const outras = await reservas(tx, barbeariaId, doCadastro, nova.inicio);
          const recusa = recusaDoCadastro(nova, outras);
          if (recusa) return { ok: false as const, erro: recusa };
        }
        const [salvo] = await tx
          .insert(agendamentos)
          .values({ barbeariaId, cadastroId, ...ids, ...agendamento })
          .returning({ id: agendamentos.id });
        return { ok: true as const, id: salvo!.id };
      });

      return gravacao.catch((erro: unknown) => {
        if (violouExclusao(erro)) return { ok: false as const, erro: "horario-ocupado" as const };
        throw erro;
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
            cadastroId: agendamentos.cadastroId,
            nomeDoAtendido: agendamentos.nomeDoAtendido,
          })
          .from(agendamentos)
          .where(doAgendamento);
        if (!alvo) return "agendamento-nao-encontrado" as const;

        await travarProfissional(tx, barbeariaId, alvo.profissionalId);
        if (alvo.cadastroId) await travarCadastro(tx, barbeariaId, alvo.cadastroId);
        const [atual] = await tx.select(registro).from(agendamentos).where(doAgendamento);
        const decisao = decidir(atual!);
        if (!decisao.ok) return decisao.erro;

        const { situacao, situacaoAlteradaEm, terminadoEm } = decisao;
        if (alvo.cadastroId) {
          const doCadastro = eq(agendamentos.cadastroId, alvo.cadastroId);
          const outras = await reservas(tx, barbeariaId, doCadastro, atual!.inicio, id);
          const depois = { ...atual!, situacao, situacaoAlteradaEm, terminadoEm };
          const titular = alvo.nomeDoAtendido === null;
          const recusa = recusaDaMudanca(atual!, depois, titular, outras);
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

    // O que ja tem resultado: alterado pela barbearia ou terminado (RD-015).
    // Todos os agendamentos do cadastro com o telefone, inclusive de dependentes (RF-056).
    async agendamentosDoTelefone(barbeariaId: string, telefone: string) {
      const linhas = await consultarAgendamentos(
        and(eq(agendamentos.barbeariaId, barbeariaId), eq(cadastrosDeClientes.telefone, telefone)),
        [asc(agendamentos.inicio), asc(agendamentos.id)],
      );
      return linhas.map(paraLeitura);
    },

    async historico(barbeariaId: string, telefone: string, agora: Date) {
      const linhas = await consultarAgendamentos(
        and(
          eq(agendamentos.barbeariaId, barbeariaId),
          eq(cadastrosDeClientes.telefone, telefone),
          or(ne(agendamentos.situacao, "agendado"), lte(agendamentos.fim, agora)),
        ),
        [desc(agendamentos.inicio), desc(agendamentos.id)],
      );
      return linhas.map(paraLeitura);
    },
  };
}

export type Repositorio = ReturnType<typeof criarRepositorio>;
