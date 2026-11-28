import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { criarAgendamento } from "../nucleo/agendamento.js";
import { diasAgendaveis, horariosLivres } from "../nucleo/disponibilidade.js";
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

  app.get("/api/agendamentos", async () => ({
    agendamentos: await repositorio.proximos(barbeariaAtual(), relogio()),
  }));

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
