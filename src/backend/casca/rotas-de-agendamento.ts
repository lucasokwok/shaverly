import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { criarAgendamento } from "../nucleo/agendamento.js";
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

export function registrarRotasDeAgendamento(
  app: FastifyInstance,
  { repositorio, barbeariaAtual, relogio }: DependenciasDeAgendamento,
) {
  app.get("/api/catalogo", async () => ({
    servicos: await repositorio.catalogo(barbeariaAtual()),
  }));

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

    const decisao = criarAgendamento(pedido, {
      agora: relogio(),
      fuso: await repositorio.fuso(barbeariaId),
      nomeDoCadastro:
        telefone.tipo === "valido"
          ? await repositorio.nomeDoCadastro(barbeariaId, telefone.telefone)
          : null,
      ...(await repositorio.servicoEVinculo(barbeariaId, servicoId, profissionalId)),
    });
    if (!decisao.ok) return reply.code(422).send({ erro: decisao.erro });

    const id = await repositorio.salvar(barbeariaId, { servicoId, profissionalId }, decisao);
    return reply.code(201).send({ id });
  });
}
