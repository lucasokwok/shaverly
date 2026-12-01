import Fastify from "fastify";
import { avaliarSaude } from "../nucleo/saude.js";
import { exigirAcesso, type DependenciasDeAcesso } from "./acesso.js";
import type { Banco } from "./banco.js";
import { registrarRepasseDoLogin } from "./repasse.js";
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

  // Rotas da equipe: exigem sessao valida e liberacao de acesso.
  app.register(async (equipe) => {
    exigirAcesso(equipe, { repositorio, verificarToken });

    equipe.get("/api/sessao", { config: { acao: "consultar-sessao" } }, async ({ acesso }) => ({
      perfil: acesso.perfil,
      profissionalId: acesso.profissionalId,
    }));

    registrarRotasDeAgendamento(equipe, { repositorio, relogio });
  });

  return app;
}
