import Fastify from "fastify";
import { avaliarSaude } from "../nucleo/saude.js";
import { exigirAcesso, exigirLogin, type DependenciasDeAcesso } from "./acesso.js";
import type { Banco } from "./banco.js";
import { registrarRepasseDoLogin } from "./repasse.js";
import { registrarConferenciaDeConta, registrarRotasDaConta } from "./rotas-da-conta.js";
import {
  registrarRotasDeAgendamento,
  type DependenciasDeAgendamento,
} from "./rotas-de-agendamento.js";

type Dependencias = { banco: Banco; urlDoLogin: string } & DependenciasDeAcesso &
  DependenciasDeAgendamento;

export function criarApp({
  banco,
  urlDoLogin,
  repositorio,
  verificarToken,
  relogio,
}: Dependencias) {
  const app = Fastify();

  app.get("/api/saude", async (_request, reply) => {
    const saude = avaliarSaude({ bancoRespondeu: await banco.responde() });
    return reply.code(saude.status === "ok" ? 200 : 503).send(saude);
  });

  registrarRepasseDoLogin(app, urlDoLogin);
  registrarConferenciaDeConta(app, { repositorio });

  // Rotas de qualquer conta logada.
  app.register(async (conta) => {
    exigirLogin(conta, verificarToken);
    registrarRotasDaConta(conta, { repositorio });
  });

  // Rotas da equipe: exigem sessao valida e liberacao de acesso.
  app.register(async (equipe) => {
    exigirAcesso(equipe, { repositorio, verificarToken });
    registrarRotasDeAgendamento(equipe, { repositorio, relogio });
  });

  return app;
}
