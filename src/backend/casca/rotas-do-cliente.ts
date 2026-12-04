import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { diasAgendaveis } from "../nucleo/disponibilidade.js";
import {
  consultarHorarios,
  consultaDeHorarios,
  type DependenciasDeAgendamento,
} from "./rotas-de-agendamento.js";

const barbeariaNaUrl = z.object({ barbeariaId: z.uuid() });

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
  });
}
