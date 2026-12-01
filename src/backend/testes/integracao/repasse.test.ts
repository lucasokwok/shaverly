import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { criarApp } from "../../casca/app.js";
import { criarBanco } from "../../casca/banco.js";
import { criarRepositorio } from "../../casca/repositorio.js";
import { criarLoginFalso } from "./login-falso.js";
import { verificarToken } from "./sessao.js";

const urlDoBanco = process.env.DATABASE_URL;
if (!urlDoBanco) throw new Error("Defina DATABASE_URL (veja .env.example)");

const banco = criarBanco(urlDoBanco);
const login = await criarLoginFalso(() => ({
  cabecalhos: {
    "set-cookie": ["sessao=abc; HttpOnly; Secure", "dados=def; Secure"],
    "set-auth-jwt": "um.token.novo",
    "x-interno": "nao repassar",
  },
  corpo: { ok: true },
}));
const dependencias = {
  banco,
  repositorio: criarRepositorio(banco),
  relogio: () => new Date(),
  verificarToken,
};
const app = criarApp({ ...dependencias, urlDoLogin: login.url });

beforeEach(() => login.pedidos.splice(0));
afterAll(async () => {
  await login.encerrar();
  await banco.encerrar();
});

describe("repasse do login", () => {
  it("leva o pedido ao endereco configurado, com origem, cookie e corpo", async () => {
    const corpo = '{"email":"dono@shaverly.example","password":"segredo"}';

    await app.inject({
      method: "POST",
      url: "/api/auth/sign-in/email",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:5173",
        cookie: "sessao=abc",
        authorization: "Bearer nao-repassar",
      },
      payload: corpo,
    });

    expect(login.pedidos).toMatchObject([
      {
        metodo: "POST",
        caminho: "/banco/auth/sign-in/email",
        corpo,
        cabecalhos: { origin: "http://localhost:5173", cookie: "sessao=abc" },
      },
    ]);
    expect(login.pedidos[0]!.cabecalhos.authorization).toBeUndefined();
  });

  it("devolve o status, os cookies, o token e o corpo", async () => {
    const resposta = await app.inject({ method: "GET", url: "/api/auth/get-session?x=1" });

    expect(login.pedidos[0]!.caminho).toBe("/banco/auth/get-session?x=1");
    expect(resposta.statusCode).toBe(200);
    expect(resposta.json()).toEqual({ ok: true });
    expect(resposta.headers["set-cookie"]).toEqual([
      "sessao=abc; HttpOnly; Secure",
      "dados=def; Secure",
    ]);
    expect(resposta.headers["set-auth-jwt"]).toBe("um.token.novo");
    expect(resposta.headers["cache-control"]).toBe("no-store");
    expect(resposta.headers["x-interno"]).toBeUndefined();
  });

  it.each(["/api/auth/../fora", "/api/auth/%2e%2e/fora", "/api/auth/x/%2E%2E/%2E%2E/fora"])(
    "nao sai do caminho configurado com %s",
    async (url) => {
      const resposta = await app.inject({ method: "GET", url });

      expect(resposta.statusCode).toBe(404);
      expect(login.pedidos).toEqual([]);
    },
  );

  it("responde 502 sem registrar o conteudo quando o login nao responde", async () => {
    const registro = vi.spyOn(console, "error").mockImplementation(() => {});
    const semLogin = criarApp({ ...dependencias, urlDoLogin: "http://127.0.0.1:1/auth" });

    const resposta = await semLogin.inject({
      method: "POST",
      url: "/api/auth/sign-in/email",
      headers: { "content-type": "application/json" },
      payload: '{"password":"segredo"}',
    });

    expect(resposta.statusCode).toBe(502);
    expect(resposta.json()).toEqual({ erro: "login-indisponivel" });
    expect(JSON.stringify(registro.mock.calls)).not.toContain("segredo");
    registro.mockRestore();
  });
});
