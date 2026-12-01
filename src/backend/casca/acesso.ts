import type { FastifyInstance } from "fastify";
import { permite, type Acao, type Acesso } from "../nucleo/permissao.js";
import type { VerificadorDeToken } from "./autenticacao.js";
import type { Repositorio } from "./repositorio.js";

declare module "fastify" {
  interface FastifyRequest {
    acesso: Acesso;
  }
  interface FastifyContextConfig {
    acao?: Acao;
  }
}

export type DependenciasDeAcesso = {
  repositorio: Repositorio;
  verificarToken: VerificadorDeToken;
};

// Vale para as rotas registradas depois, no mesmo escopo. Rota sem acao declarada e recusada.
export function exigirAcesso(
  app: FastifyInstance,
  { repositorio, verificarToken }: DependenciasDeAcesso,
) {
  app.decorateRequest("acesso");
  app.addHook("onRequest", async (request, reply) => {
    const token = /^Bearer (\S+)$/.exec(request.headers.authorization ?? "")?.[1];
    let contaId: string | null = null;
    try {
      if (token) contaId = await verificarToken(token);
    } catch (erro) {
      console.error("Chaves do login indisponiveis:", (erro as Error).message);
      return reply.code(503).send({ erro: "login-indisponivel" });
    }
    if (!contaId) return reply.code(401).send({ erro: "sessao-invalida" });

    // A liberacao e consultada a cada pedido, pois o token sobrevive a ela (RD-018).
    const acesso = await repositorio.acessoDaConta(contaId);
    if (!acesso) return reply.code(403).send({ erro: "sem-acesso" });

    const { acao } = request.routeOptions.config;
    if (!acao || !permite(acesso.perfil, acao)) {
      return reply.code(403).send({ erro: "acao-nao-permitida" });
    }
    request.acesso = acesso;
  });
}
