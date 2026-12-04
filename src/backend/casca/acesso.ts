import type { FastifyInstance } from "fastify";
import { permite, type Acao, type Acesso } from "../nucleo/permissao.js";
import type { ContaDoToken, VerificadorDeToken } from "./autenticacao.js";
import type { Repositorio } from "./repositorio.js";

declare module "fastify" {
  interface FastifyRequest {
    acesso: Acesso;
    conta: ContaDoToken;
    cliente: ClienteDaConta;
  }
  interface FastifyContextConfig {
    acao?: Acao;
  }
}

type ClienteDaConta = {
  id: string;
  nome: string;
  telefone: string;
  barbeariaFavoritaId: string | null;
};

export type DependenciasDeAcesso = {
  repositorio: Repositorio;
  verificarToken: VerificadorDeToken;
};

// Exige um token valido, de qualquer conta. Vale para as rotas registradas depois, no mesmo escopo.
export function exigirLogin(app: FastifyInstance, verificarToken: VerificadorDeToken) {
  app.decorateRequest("conta");
  app.addHook("onRequest", async (request, reply) => {
    const token = /^Bearer (\S+)$/.exec(request.headers.authorization ?? "")?.[1];
    let conta: ContaDoToken | null = null;
    try {
      if (token) conta = await verificarToken(token);
    } catch (erro) {
      console.error("Chaves do login indisponiveis:", (erro as Error).message);
      return reply.code(503).send({ erro: "login-indisponivel" });
    }
    if (!conta) return reply.code(401).send({ erro: "sessao-invalida" });
    request.conta = conta;
  });
}

// Exige o login e a liberacao da equipe. Rota sem acao declarada e recusada.
export function exigirAcesso(
  app: FastifyInstance,
  { repositorio, verificarToken }: DependenciasDeAcesso,
) {
  exigirLogin(app, verificarToken);
  app.decorateRequest("acesso");
  app.addHook("onRequest", async (request, reply) => {
    // A liberacao e consultada a cada pedido, pois o token sobrevive a ela (RD-018).
    const acesso = await repositorio.acessoDaConta(request.conta.contaId);
    if (!acesso) return reply.code(403).send({ erro: "sem-acesso" });

    const { acao } = request.routeOptions.config;
    if (!acao || !permite(acesso.perfil, acao)) {
      return reply.code(403).send({ erro: "acao-nao-permitida" });
    }
    request.acesso = acesso;
  });
}

// Exige o login de uma conta de cliente com nome e telefone (RF-074).
// A equipe usando a mesma conta como cliente fica para depois (RD-019).
export function exigirCliente(
  app: FastifyInstance,
  { repositorio, verificarToken }: DependenciasDeAcesso,
) {
  exigirLogin(app, verificarToken);
  app.decorateRequest("cliente");
  app.addHook("onRequest", async (request, reply) => {
    const { contaId } = request.conta;
    if (await repositorio.acessoDaConta(contaId)) {
      return reply.code(403).send({ erro: "conta-da-equipe" });
    }
    const cliente = await repositorio.clienteDaConta(contaId);
    if (!cliente) return reply.code(403).send({ erro: "sem-dados" });
    request.cliente = cliente;
  });
}
