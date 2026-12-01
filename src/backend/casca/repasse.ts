import type { FastifyInstance } from "fastify";

// Somente o que o login precisa. O pedido leva senhas: nada aqui e registrado (ADR 0007).
const DO_PEDIDO = ["accept", "content-type", "cookie", "origin", "user-agent"];
const DA_RESPOSTA = ["content-type", "set-auth-jwt"];

export function registrarRepasseDoLogin(app: FastifyInstance, urlDoLogin: string) {
  const base = new URL(urlDoLogin).href;

  app.register(async (rotas) => {
    // O corpo segue como chegou.
    rotas.removeAllContentTypeParsers();
    rotas.addContentTypeParser("*", { parseAs: "buffer" }, (_request, corpo, pronto) =>
      pronto(null, corpo),
    );

    rotas.route({
      method: ["GET", "POST"],
      url: "/api/auth/*",
      async handler(request, reply) {
        const destino = new URL(base + request.url.slice("/api/auth".length));
        // O endereco e normalizado antes de conferir que continua sob o configurado.
        if (!destino.href.startsWith(`${base}/`)) {
          return reply.code(404).send({ erro: "nao-encontrado" });
        }

        const headers = new Headers();
        for (const nome of DO_PEDIDO) {
          const valor = request.headers[nome];
          if (typeof valor === "string") headers.set(nome, valor);
        }

        let resposta: Response;
        let corpo: Buffer;
        try {
          resposta = await fetch(destino, {
            method: request.method,
            headers,
            body: request.body ? new Uint8Array(request.body as Buffer) : undefined,
            redirect: "manual",
            signal: AbortSignal.timeout(10_000),
          });
          corpo = Buffer.from(await resposta.arrayBuffer());
        } catch (erro) {
          console.error("Login indisponivel:", (erro as Error).message);
          return reply.code(502).send({ erro: "login-indisponivel" });
        }

        for (const nome of DA_RESPOSTA) {
          const valor = resposta.headers.get(nome);
          if (valor) reply.header(nome, valor);
        }
        const cookies = resposta.headers.getSetCookie();
        if (cookies.length) reply.header("set-cookie", cookies);
        return reply.code(resposta.status).header("cache-control", "no-store").send(corpo);
      },
    });
  });
}
