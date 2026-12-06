import { randomInt } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { gerarSenha } from "../nucleo/conta-do-balcao.js";
import type { Repositorio } from "./repositorio.js";

const criada = z.object({ user: z.object({ id: z.string().min(1) }) });

// A conta do balcao: o dono a gera e recebe o e-mail e a senha uma unica vez (RD-027).
export function registrarRotasDaContaDoBalcao(
  app: FastifyInstance,
  { repositorio, urlDoLogin }: { repositorio: Repositorio; urlDoLogin: string },
) {
  const doDono = { config: { acao: "gerir-conta-do-balcao" as const } };

  app.get("/api/conta-do-balcao", doDono, async (request, reply) => {
    const email = await repositorio.contaDoBalcao(request.acesso.barbeariaId);
    return reply.header("cache-control", "no-store").send({ email });
  });

  app.post("/api/conta-do-balcao", doDono, async (request, reply) => {
    // Nao pode ser guardada por nenhum cache: a resposta tem a senha.
    reply.header("cache-control", "no-store");
    const senha = gerarSenha(randomInt);
    const { origin } = request.headers;

    // A senha vai somente ao login, e nada daqui a registra (ADR 0007).
    const cadastrar = async (email: string) => {
      try {
        const resposta = await fetch(`${urlDoLogin}/sign-up/email`, {
          method: "POST",
          headers: { "content-type": "application/json", ...(origin && { origin }) },
          body: JSON.stringify({ email, password: senha, name: "Balcão" }),
          signal: AbortSignal.timeout(10_000),
        });
        if (!resposta.ok) {
          console.error("Login recusou o cadastro da conta do balcao:", resposta.status);
          return null;
        }
        const conta = criada.safeParse(await resposta.json());
        return conta.success ? conta.data.user.id : null;
      } catch (erro) {
        console.error("Login indisponivel:", (erro as Error).message);
        return null;
      }
    };

    const resultado = await repositorio.gerarContaDoBalcao(request.acesso.barbeariaId, cadastrar);
    if (resultado.ok) return reply.code(201).send({ email: resultado.email, senha });
    const codigo = resultado.erro === "login-indisponivel" ? 502 : 409;
    return reply.code(codigo).send({ erro: resultado.erro });
  });
}
