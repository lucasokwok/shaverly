import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { diasAgendaveis } from "../nucleo/disponibilidade.js";
import {
  agendar,
  consultarHorarios,
  consultaDeHorarios,
  type DependenciasDeAgendamento,
} from "./rotas-de-agendamento.js";

const barbeariaNaUrl = z.object({ barbeariaId: z.uuid() });
const pedidoDoCliente = z.object({
  servicoId: z.uuid(),
  profissionalId: z.uuid(),
  inicio: z.string().max(30),
});

// Autoagendamento: o cliente escolhe a barbearia e ve o que agendar nela (RF-074).
// A barbearia vem da URL, nao de uma liberacao; o cliente so ve o catalogo e os horarios livres.
export function registrarRotasDoCliente(
  app: FastifyInstance,
  { repositorio, relogio }: DependenciasDeAgendamento,
) {
  app.get("/api/barbearias", async () => ({ barbearias: await repositorio.listarBarbearias() }));

  // Confere a barbearia da URL antes das rotas abaixo.
  app.register(async (daBarbearia) => {
    daBarbearia.addHook("preHandler", async (request, reply) => {
      const url = barbeariaNaUrl.safeParse(request.params);
      if (!url.success || !(await repositorio.barbeariaExiste(url.data.barbeariaId))) {
        return reply.code(404).send({ erro: "barbearia-nao-encontrada" });
      }
    });

    daBarbearia.get("/api/barbearias/:barbeariaId/catalogo", async (request) => {
      const { barbeariaId } = barbeariaNaUrl.parse(request.params);
      const { fuso } = await repositorio.configuracao(barbeariaId);
      return {
        dias: diasAgendaveis(relogio(), fuso),
        servicos: await repositorio.catalogo(barbeariaId),
      };
    });

    daBarbearia.get("/api/barbearias/:barbeariaId/horarios", async (request, reply) => {
      const consulta = consultaDeHorarios.safeParse(request.query);
      if (!consulta.success) return reply.code(400).send({ erro: "entrada-invalida" });

      const { barbeariaId } = barbeariaNaUrl.parse(request.params);
      const resultado = await consultarHorarios(repositorio, barbeariaId, consulta.data, relogio());
      if ("erro" in resultado) return reply.code(422).send(resultado);
      return resultado;
    });

    // O cliente agenda so para si, com o nome e o telefone da conta (RF-074).
    daBarbearia.post("/api/barbearias/:barbeariaId/agendamentos", async (request, reply) => {
      const entrada = pedidoDoCliente.safeParse(request.body);
      if (!entrada.success) return reply.code(400).send({ erro: "entrada-invalida" });

      const { barbeariaId } = barbeariaNaUrl.parse(request.params);
      const { id, nome, telefone } = request.cliente;
      const pedido = { ...entrada.data, nome, telefone, paraDependente: false, nomeDoDependente: "" };
      const gravado = await agendar(repositorio, barbeariaId, pedido, relogio(), id);
      // Para o cliente, a reserva do titular e a dele mesmo.
      if (!gravado.ok && gravado.erro === "titular-ocupado") {
        return reply.code(422).send({ erro: "cliente-ocupado" });
      }
      if (!gravado.ok) return reply.code(422).send({ erro: gravado.erro });
      return reply.code(201).send({ id: gravado.id });
    });
  });
}
