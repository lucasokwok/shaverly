import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { criarAgendamento } from "../nucleo/agendamento.js";
import { diasAgendaveis, horariosLivres } from "../nucleo/disponibilidade.js";
import {
  alterarSituacao,
  mudancasPermitidas,
  SITUACOES,
  situacaoAtual,
} from "../nucleo/situacao.js";
import { lerTelefone } from "../nucleo/telefone.js";
import type { Repositorio } from "./repositorio.js";

export type DependenciasDeAgendamento = {
  repositorio: Repositorio;
  // Ate existir login, a barbearia e fixada pelo servidor (RD-012).
  barbeariaAtual: () => string;
  relogio: () => Date;
};

const texto = z.string().max(120);
const pedidoDeAgendamento = z.object({
  telefone: z.string().max(30),
  nome: texto,
  paraDependente: z.boolean(),
  nomeDoDependente: texto,
  servicoId: z.uuid(),
  profissionalId: z.uuid(),
  inicio: z.string().max(30),
});

const consultaDeCadastro = z.object({ telefone: z.string().max(30) });
const consultaDeHorarios = z.object({
  servicoId: z.uuid(),
  profissionalId: z.uuid(),
  data: z.iso.date(),
});

const consultaDaAgenda = z.object({ data: z.iso.date().optional() });
const agendamentoNaUrl = z.object({ id: z.uuid() });
const pedidoDeSituacao = z.object({ situacao: z.enum(SITUACOES) });

export function registrarRotasDeAgendamento(
  app: FastifyInstance,
  { repositorio, barbeariaAtual, relogio }: DependenciasDeAgendamento,
) {
  app.get("/api/catalogo", async () => {
    const barbeariaId = barbeariaAtual();
    const { fuso } = await repositorio.configuracao(barbeariaId);
    return {
      dias: diasAgendaveis(relogio(), fuso),
      servicos: await repositorio.catalogo(barbeariaId),
    };
  });

  app.get("/api/horarios", async (request, reply) => {
    const consulta = consultaDeHorarios.safeParse(request.query);
    if (!consulta.success) return reply.code(400).send({ erro: "entrada-invalida" });

    const { servicoId, profissionalId, data } = consulta.data;
    const barbeariaId = barbeariaAtual();
    const agora = relogio();
    const { servico, profissionalRealizaServico } = await repositorio.servicoEVinculo(
      barbeariaId,
      servicoId,
      profissionalId,
    );
    if (!servico) return reply.code(422).send({ erro: "servico-nao-encontrado" });
    if (!profissionalRealizaServico) {
      return reply.code(422).send({ erro: "profissional-nao-realiza-servico" });
    }

    return {
      horarios: horariosLivres({
        data,
        agora,
        duracaoMinutos: servico.duracaoMinutos,
        ...(await repositorio.configuracao(barbeariaId)),
        ...(await repositorio.agendaDoProfissional(barbeariaId, profissionalId, agora)),
      }),
    };
  });

  app.get("/api/cadastro", async (request, reply) => {
    const consulta = consultaDeCadastro.safeParse(request.query);
    if (!consulta.success) return reply.code(400).send({ erro: "entrada-invalida" });

    const telefone = lerTelefone(consulta.data.telefone);
    if (telefone.tipo !== "valido") return reply.code(422).send({ erro: "telefone-invalido" });

    const nome = await repositorio.nomeDoCadastro(barbeariaAtual(), telefone.telefone);
    return { cadastro: nome === null ? null : { nome } };
  });

  app.get("/api/agendamentos", async (request, reply) => {
    const consulta = consultaDaAgenda.safeParse(request.query);
    if (!consulta.success) return reply.code(400).send({ erro: "entrada-invalida" });

    const barbeariaId = barbeariaAtual();
    const agora = relogio();
    const { fuso } = await repositorio.configuracao(barbeariaId);
    // O primeiro dia agendavel e hoje, no fuso da barbearia.
    const data = consulta.data.data ?? diasAgendaveis(agora, fuso)[0]!;
    const doDia = await repositorio.doDia(barbeariaId, data);

    return {
      data,
      agendamentos: doDia.map(({ situacaoAlteradaEm, ...a }) => {
        const registro = { ...a, situacaoAlteradaEm };
        return {
          ...a,
          situacao: situacaoAtual(registro, agora),
          mudancas: mudancasPermitidas(registro, agora),
        };
      }),
    };
  });

  app.post("/api/agendamentos/:id/situacao", async (request, reply) => {
    const alvo = agendamentoNaUrl.safeParse(request.params);
    const entrada = pedidoDeSituacao.safeParse(request.body);
    if (!alvo.success || !entrada.success) {
      return reply.code(400).send({ erro: "entrada-invalida" });
    }

    const agora = relogio();
    const resultado = await repositorio.alterarSituacao(barbeariaAtual(), alvo.data.id, (atual) =>
      alterarSituacao(atual, entrada.data.situacao, agora),
    );
    if (resultado === "alterado") return reply.code(204).send();
    const codigo = resultado === "agendamento-nao-encontrado" ? 404 : 422;
    return reply.code(codigo).send({ erro: resultado });
  });

  app.get("/api/historico", async (request, reply) => {
    const consulta = consultaDeCadastro.safeParse(request.query);
    if (!consulta.success) return reply.code(400).send({ erro: "entrada-invalida" });

    const telefone = lerTelefone(consulta.data.telefone);
    if (telefone.tipo !== "valido") return reply.code(422).send({ erro: "telefone-invalido" });

    const barbeariaId = barbeariaAtual();
    const agora = relogio();
    const nome = await repositorio.nomeDoCadastro(barbeariaId, telefone.telefone);
    const passados = await repositorio.historico(barbeariaId, telefone.telefone, agora);

    return {
      cadastro: nome === null ? null : { nome },
      agendamentos: passados.map((a) => ({
        id: a.id,
        inicio: a.inicio,
        fuso: a.fuso,
        situacao: situacaoAtual(a, agora),
        servico: a.servico,
        profissional: a.profissional,
        precoCentavos: a.precoCentavos,
        dependente: a.responsavel === null ? null : a.atendido,
      })),
    };
  });

  app.post("/api/agendamentos", async (request, reply) => {
    const entrada = pedidoDeAgendamento.safeParse(request.body);
    if (!entrada.success) return reply.code(400).send({ erro: "entrada-invalida" });

    const { servicoId, profissionalId, ...pedido } = entrada.data;
    const barbeariaId = barbeariaAtual();
    const telefone = lerTelefone(pedido.telefone);

    const agora = relogio();
    const decisao = criarAgendamento(pedido, {
      agora,
      ...(await repositorio.configuracao(barbeariaId)),
      ...(await repositorio.agendaDoProfissional(barbeariaId, profissionalId, agora)),
      nomeDoCadastro:
        telefone.tipo === "valido"
          ? await repositorio.nomeDoCadastro(barbeariaId, telefone.telefone)
          : null,
      ...(await repositorio.servicoEVinculo(barbeariaId, servicoId, profissionalId)),
    });
    if (!decisao.ok) return reply.code(422).send({ erro: decisao.erro });

    const id = await repositorio.salvar(barbeariaId, { servicoId, profissionalId }, decisao);
    if (id === null) return reply.code(422).send({ erro: "horario-ocupado" });
    return reply.code(201).send({ id });
  });
}
