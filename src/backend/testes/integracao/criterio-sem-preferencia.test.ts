import { afterAll, describe, expect, it } from "vitest";
import { criarApp } from "../../casca/app.js";
import { criarBanco } from "../../casca/banco.js";
import { criarRepositorio } from "../../casca/repositorio.js";
import { criarBarbeariaDeTeste } from "./apoio.js";
import { comSessao, liberarConta, SEM_LOGIN, verificarToken } from "./sessao.js";

const urlDoBanco = process.env.DATABASE_URL;
if (!urlDoBanco) throw new Error("Defina DATABASE_URL (veja .env.example)");

const banco = criarBanco(urlDoBanco);
const repositorio = criarRepositorio(banco);
const app = criarApp({ banco, repositorio, verificarToken, urlDoLogin: SEM_LOGIN, relogio: () => new Date() });
afterAll(() => banco.encerrar());

async function cenario() {
  const barbearia = await criarBarbeariaDeTeste(banco);
  const dono = comSessao(app, (await liberarConta(repositorio, barbearia.id)).token);
  return { barbearia, dono };
}

describe("criterio do dono (RF-028)", () => {
  const ler = { method: "GET" as const, url: "/api/sem-preferencia" };
  const gravar = (criterio: string) => ({ method: "PUT" as const, url: "/api/sem-preferencia", payload: { criterio } });

  it("comeca em menos atendimentos e pode virar aleatorio, so na propria barbearia", async () => {
    const { dono } = await cenario();
    const outra = await cenario();
    expect((await dono.inject(ler)).json()).toMatchObject({ criterio: "menos-atendimentos" });

    expect((await dono.inject(gravar("aleatorio"))).statusCode).toBe(204);

    expect((await dono.inject(ler)).json()).toMatchObject({ criterio: "aleatorio" });
    expect((await outra.dono.inject(ler)).json()).toMatchObject({ criterio: "menos-atendimentos" });
    expect((await dono.inject(gravar("o-mais-alto"))).statusCode).toBe(400);
  });

  it.each(["subconta", "barbeiro"] as const)("o perfil %s nao muda o criterio", async (perfil) => {
    const { barbearia } = await cenario();
    const profissionalId = perfil === "barbeiro" ? barbearia.rafael : null;
    const { token } = await liberarConta(repositorio, barbearia.id, perfil, profissionalId);

    expect((await comSessao(app, token).inject(gravar("aleatorio"))).statusCode).toBe(403);
  });
});
