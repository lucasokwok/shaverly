import { and, asc, eq, gt } from "drizzle-orm";
import type { DecisaoDeAgendamento } from "../nucleo/agendamento.js";
import type { Banco } from "./banco.js";
import {
  agendamentos,
  barbearias,
  cadastrosDeClientes,
  expedientes,
  profissionais,
  servicos,
  vinculos,
} from "./esquema.js";

type AgendamentoAceito = Extract<DecisaoDeAgendamento, { ok: true }>;

// Codigo do PostgreSQL para a restricao que impede sobreposicao (ADR 0006).
function violouExclusao(erro: unknown) {
  const causa = erro instanceof Error ? erro.cause : undefined;
  return typeof causa === "object" && causa !== null && "code" in causa && causa.code === "23P01";
}

// Toda consulta recebe a barbearia e filtra por ela (RD-005).
export function criarRepositorio({ db }: Banco) {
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
      const ocupados = await db
        .select({ inicio: agendamentos.inicio, fim: agendamentos.fim })
        .from(agendamentos)
        .where(
          and(
            eq(agendamentos.barbeariaId, barbeariaId),
            eq(agendamentos.profissionalId, profissionalId),
            gt(agendamentos.fim, agora),
          ),
        );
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

    // Devolve null se outro agendamento ocupar o horario antes da gravacao.
    async salvar(
      barbeariaId: string,
      ids: { servicoId: string; profissionalId: string },
      { agendamento, cliente }: AgendamentoAceito,
    ) {
      const gravacao = db.transaction(async (tx) => {
        // Uma gravacao por vez para cada profissional. Sem esta trava, a restricao de
        // exclusao pode terminar em deadlock entre pedidos simultaneos (ADR 0006).
        await tx
          .select({ id: profissionais.id })
          .from(profissionais)
          .where(
            and(
              eq(profissionais.barbeariaId, barbeariaId),
              eq(profissionais.id, ids.profissionalId),
            ),
          )
          .for("no key update");

        let cadastroId: string | null = null;
        if (cliente) {
          // Se o telefone ja existir, inclusive por um pedido simultaneo, o nome e mantido.
          const [cadastro] = await tx
            .insert(cadastrosDeClientes)
            .values({ barbeariaId, ...cliente })
            .onConflictDoUpdate({
              target: [cadastrosDeClientes.barbeariaId, cadastrosDeClientes.telefone],
              set: { telefone: cliente.telefone },
            })
            .returning({ id: cadastrosDeClientes.id });
          cadastroId = cadastro!.id;
        }
        const [salvo] = await tx
          .insert(agendamentos)
          .values({ barbeariaId, cadastroId, ...ids, ...agendamento })
          .returning({ id: agendamentos.id });
        return salvo!.id;
      });

      return gravacao.catch((erro: unknown) => {
        if (violouExclusao(erro)) return null;
        throw erro;
      });
    },

    async proximos(barbeariaId: string, agora: Date) {
      const linhas = await db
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
        .where(and(eq(agendamentos.barbeariaId, barbeariaId), gt(agendamentos.fim, agora)))
        .orderBy(asc(agendamentos.inicio), asc(agendamentos.id));

      return linhas.map(({ agendamento: a, cadastro, servico, profissional, fuso }) => ({
        id: a.id,
        inicio: a.inicio.toISOString(),
        fim: a.fim.toISOString(),
        fuso,
        precoCentavos: a.precoCentavos,
        servico,
        profissional,
        atendido: a.nomeDoAtendido ?? cadastro!.nome,
        responsavel: a.nomeDoAtendido && cadastro ? cadastro.nome : null,
        telefone: cadastro?.telefone ?? null,
      }));
    },
  };
}

export type Repositorio = ReturnType<typeof criarRepositorio>;
