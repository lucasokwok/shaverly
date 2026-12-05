import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { criarApp } from "../../casca/app.js";
import { criarBanco } from "../../casca/banco.js";
import { criarRepositorio } from "../../casca/repositorio.js";
import { criarBarbeariaDeTeste } from "./apoio.js";
import { assinar, comSessao, liberarConta, SEM_LOGIN, verificarToken } from "./sessao.js";

const urlDoBanco = process.env.DATABASE_URL;
if (!urlDoBanco) throw new Error("Defina DATABASE_URL (veja .env.example)");

const banco = criarBanco(urlDoBanco);
const repositorio = criarRepositorio(banco);
const app = criarApp({
  banco,
  repositorio,
  verificarToken,
  urlDoLogin: SEM_LOGIN,
  relogio: () => new Date("2026-11-28T12:00:00Z"),
});
afterAll(() => banco.encerrar());

const foto = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 1]).toString("base64")}`;
const outra = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 2]).toString("base64")}`;

async function cenario() {
  const barbearia = await criarBarbeariaDeTeste(banco);
  const entrar = async (perfil: "dono" | "subconta" | "barbeiro" = "dono", quem?: string) =>
    comSessao(app, (await liberarConta(repositorio, barbearia.id, perfil, quem ?? null)).token);
  const dono = await entrar();
  const url = (id: string) => `/api/barbeiros/${id}/foto`;
  const enviar = (id: string, payload: object, conta = dono) =>
    conta.inject({ method: "PUT", url: url(id), payload });
  const remover = (id: string, conta = dono) => conta.inject({ method: "DELETE", url: url(id) });
  const fotoDe = async (id: string) =>
    (
      (await dono.inject({ method: "GET", url: "/api/barbeiros" })).json().barbeiros as {
        id: string;
        foto: string | null;
      }[]
    ).find((b) => b.id === id)!.foto;
  return { barbearia, entrar, enviar, remover, fotoDe };
}

describe("foto do barbeiro (RD-026)", () => {
  it("o dono envia, troca e remove", async () => {
    const { barbearia, enviar, remover, fotoDe } = await cenario();
    expect(await fotoDe(barbearia.rafael)).toBeNull();

    expect((await enviar(barbearia.rafael, { foto })).statusCode).toBe(204);
    expect(await fotoDe(barbearia.rafael)).toBe(foto);
    await enviar(barbearia.rafael, { foto: outra });
    expect(await fotoDe(barbearia.rafael)).toBe(outra);
    expect(await fotoDe(barbearia.marcos)).toBeNull();

    expect((await remover(barbearia.rafael)).statusCode).toBe(204);
    expect(await fotoDe(barbearia.rafael)).toBeNull();
  });

  it("recusa o que nao e uma foto, sem gravar", async () => {
    const { barbearia, enviar, fotoDe } = await cenario();

    const resposta = await enviar(barbearia.rafael, { foto: "data:text/html;base64,PGI+" });

    expect(resposta.statusCode).toBe(422);
    expect(resposta.json()).toEqual({ erro: "foto-invalida" });
    expect(await fotoDe(barbearia.rafael)).toBeNull();
  });

  it("nao alcanca barbeiro de outra barbearia", async () => {
    const um = await cenario();
    const dois = await cenario();

    expect((await um.enviar(dois.barbearia.rafael, { foto })).statusCode).toBe(404);
    await dois.enviar(dois.barbearia.rafael, { foto });
    expect((await um.remover(dois.barbearia.rafael)).statusCode).toBe(404);
    expect(await dois.fotoDe(dois.barbearia.rafael)).toBe(foto);
  });

  it("vai no catalogo do balcao e no do cliente, com o destaque", async () => {
    const { barbearia, entrar, enviar } = await cenario();
    await enviar(barbearia.rafael, { foto });
    const dono = await entrar();
    await dono.inject({
      method: "PUT",
      url: "/api/sem-preferencia",
      payload: { destaqueId: barbearia.marcos },
    });
    const cliente = comSessao(app, await assinar(randomUUID(), { email: `${randomUUID()}@x.example` }));
    await cliente.inject({
      method: "POST",
      url: "/api/clientes",
      payload: { nome: "Ana Souza", telefone: `119${String(Date.now()).slice(-8)}` },
    });

    for (const [conta, url] of [
      [await entrar("subconta"), "/api/catalogo"],
      [cliente, `/api/barbearias/${barbearia.id}/catalogo`],
    ] as const) {
      const resposta = await conta.inject({ method: "GET", url });

      expect(resposta.json().equipe).toEqual([
        { id: barbearia.marcos, rotulo: "Marcos", foto: null, destaque: true },
        { id: barbearia.rafael, rotulo: "Rafael", foto, destaque: false },
      ]);
    }
  });

  it("recusa a subconta e o barbeiro", async () => {
    const { barbearia, entrar, enviar, remover } = await cenario();
    for (const conta of [await entrar("subconta"), await entrar("barbeiro", barbearia.rafael)]) {
      expect((await enviar(barbearia.rafael, { foto }, conta)).statusCode).toBe(403);
      expect((await remover(barbearia.rafael, conta)).statusCode).toBe(403);
    }
  });
});
