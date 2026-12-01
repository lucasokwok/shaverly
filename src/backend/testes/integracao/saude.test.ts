import { afterEach, describe, expect, it } from "vitest";
import { criarApp } from "../../casca/app.js";
import { criarBanco, type Banco } from "../../casca/banco.js";
import { criarRepositorio } from "../../casca/repositorio.js";
import { SEM_LOGIN, verificarToken } from "./sessao.js";

const urlDoBanco = process.env.DATABASE_URL;
if (!urlDoBanco) throw new Error("Defina DATABASE_URL (veja .env.example)");

let banco: Banco | undefined;

async function consultarSaude(url: string) {
  banco = criarBanco(url);
  const app = criarApp({
    banco,
    repositorio: criarRepositorio(banco),
    verificarToken,
    urlDoLogin: SEM_LOGIN,
    relogio: () => new Date(),
  });
  const resposta = await app.inject({ method: "GET", url: "/api/saude" });
  await app.close();
  return resposta;
}

afterEach(async () => {
  await banco?.encerrar();
});

describe("GET /api/saude", () => {
  it("responde 200 quando o banco real responde", async () => {
    const resposta = await consultarSaude(urlDoBanco);

    expect(resposta.statusCode).toBe(200);
    expect(resposta.json()).toEqual({ status: "ok", banco: "conectado" });
  });

  it("responde 503 quando o banco esta inacessivel", async () => {
    const resposta = await consultarSaude("postgres://x:x@127.0.0.1:1/x");

    expect(resposta.statusCode).toBe(503);
    expect(resposta.json()).toEqual({ status: "degradado", banco: "indisponivel" });
  });
});
