import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { lerAceite } from "../nucleo/convite.js";
import type { Repositorio } from "./repositorio.js";

const aceite = z.object({ email: z.string().max(200), senha: z.string().max(200) });
const criada = z.object({ user: z.object({ id: z.string().min(1) }) });

// Rota aberta: o convidado cria a conta aqui, e nao pelo repasse, porque o acesso so pode ir
// para uma conta nova. Quem prova isso e o login, ao aceitar o cadastro (RD-026).
export function registrarAceiteDeConvite(
  app: FastifyInstance,
  { repositorio, urlDoLogin }: { repositorio: Repositorio; urlDoLogin: string },
) {
  app.post("/api/convites/aceite", async (request, reply) => {
    const entrada = aceite.safeParse(request.body);
    const dados = entrada.success ? lerAceite(entrada.data) : null;
    if (!dados) return reply.code(400).send({ erro: "entrada-invalida" });
    // A mesma resposta para quem nao foi convidado e para o e-mail que ja tem conta.
    const recusar = () => reply.code(422).send({ erro: "convite-nao-aceito" });
    const convite = await repositorio.conviteDoEmail(dados.email);
    if (!convite) return recusar();

    // A senha vai somente ao login, e nada daqui e registrado (ADR 0007).
    const { origin } = request.headers;
    let resposta: Response;
    let corpo: unknown;
    try {
      resposta = await fetch(`${urlDoLogin}/sign-up/email`, {
        method: "POST",
        headers: { "content-type": "application/json", ...(origin && { origin }) },
        body: JSON.stringify({ email: dados.email, password: dados.senha, name: convite.nome }),
        signal: AbortSignal.timeout(10_000),
      });
      corpo = await resposta.json();
    } catch (erro) {
      console.error("Login indisponivel:", (erro as Error).message);
      return reply.code(502).send({ erro: "login-indisponivel" });
    }
    if (resposta.status === 422) return recusar();
    const conta = resposta.ok ? criada.safeParse(corpo) : null;
    if (!conta?.success) {
      console.error("Login recusou o cadastro do convidado:", resposta.status);
      return reply.code(502).send({ erro: "login-indisponivel" });
    }

    if (!(await repositorio.aceitarConvite(dados.email, conta.data.user.id))) return recusar();
    return reply.code(201).send({ perfil: "barbeiro" });
  });
}
