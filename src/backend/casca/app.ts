import Fastify from "fastify";
import { avaliarSaude } from "../nucleo/saude.js";
import type { Banco } from "./banco.js";
import {
  registrarRotasDeAgendamento,
  type DependenciasDeAgendamento,
} from "./rotas-de-agendamento.js";

export function criarApp({ banco, ...agendamento }: { banco: Banco } & DependenciasDeAgendamento) {
  const app = Fastify();

  app.get("/api/saude", async (_request, reply) => {
    const saude = avaliarSaude({ bancoRespondeu: await banco.responde() });
    return reply.code(saude.status === "ok" ? 200 : 503).send(saude);
  });

  registrarRotasDeAgendamento(app, agendamento);

  return app;
}
