import { randomInt, randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { criarApp } from "../../casca/app.js";
import { criarBanco } from "../../casca/banco.js";
import { contasDeClientes, fichasDeClientes } from "../../casca/esquema.js";
import { criarRepositorio } from "../../casca/repositorio.js";
import { criarBarbeariaDeTeste } from "./apoio.js";
import { comSessao, liberarConta, SEM_LOGIN, verificarToken } from "./sessao.js";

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

const novoTelefone = () => `119${String(randomInt(1e8)).padStart(8, "0")}`;

// Uma barbearia com uma ficha ligada a uma conta e outra sem conta.
async function preparar() {
  const barbearia = await criarBarbeariaDeTeste(banco);
  const email = `${randomUUID()}@cliente.example`;
  const [conta] = await banco.db
    .insert(contasDeClientes)
    .values({ contaId: randomUUID(), nome: "Outro nome", email, telefone: novoTelefone() })
    .returning();
  const comConta = { nome: "José da Silva", telefone: novoTelefone() };
  const semConta = { nome: "Josefa Souza", telefone: novoTelefone() };
  await banco.db.insert(fichasDeClientes).values([
    { barbeariaId: barbearia.id, ...comConta, contaDeClienteId: conta!.id },
    { barbeariaId: barbearia.id, ...semConta },
  ]);
  const { token } = await liberarConta(repositorio, barbearia.id);
  const buscar = (query: Record<string, string>) =>
    comSessao(app, token).inject({ method: "GET", url: "/api/fichas", query });
  const criar = (payload: object, comToken = token) =>
    comSessao(app, comToken).inject({ method: "POST", url: "/api/fichas", payload });
  return { barbearia, criar, buscar, comConta: { ...comConta, login: email }, semConta: { ...semConta, login: null } };
}

describe("GET /api/fichas", () => {
  it("lista, pelo nome, as fichas da barbearia com o login de quem tem conta", async () => {
    const { buscar, comConta, semConta } = await preparar();
    // Outra barbearia com os mesmos nomes (RD-005).
    await preparar();

    const resposta = await buscar({ nome: "jose" });

    expect(resposta.statusCode).toBe(200);
    expect(resposta.json()).toEqual({ fichas: [comConta, semConta] });
  });

  it("combina o nome com o login", async () => {
    const { buscar, comConta } = await preparar();

    const resposta = await buscar({ nome: "jose", login: comConta.login.slice(0, 13) });

    expect(resposta.json()).toEqual({ fichas: [comConta] });
  });

  it("recusa a entrada grande demais", async () => {
    const { buscar } = await preparar();

    expect((await buscar({ nome: "a".repeat(121) })).statusCode).toBe(400);
  });
});

describe("POST /api/fichas", () => {
  it("cria a ficha na barbearia, guardando so os digitos do telefone", async () => {
    const { criar, buscar } = await preparar();
    const telefone = novoTelefone();
    const formatado = `(${telefone.slice(0, 2)}) ${telefone.slice(2, 7)}-${telefone.slice(7)}`;

    const resposta = await criar({ nome: " Paulo Lima ", telefone: formatado });

    expect(resposta.statusCode).toBe(201);
    expect(resposta.json()).toEqual({ ficha: { nome: "Paulo Lima", telefone } });
    expect((await buscar({ telefone })).json().fichas).toEqual([
      { nome: "Paulo Lima", telefone, login: null },
    ]);
  });

  it("nao altera a ficha de um telefone ja cadastrado", async () => {
    const { criar, buscar, semConta } = await preparar();

    const resposta = await criar({ nome: "Outro", telefone: semConta.telefone });

    expect(resposta.statusCode).toBe(409);
    expect(resposta.json()).toEqual({ erro: "telefone-ja-cadastrado" });
    expect((await buscar({ telefone: semConta.telefone })).json().fichas).toEqual([semConta]);
  });

  it.each([
    [{ nome: "  ", telefone: "11977776666" }, "nome-vazio"],
    [{ nome: "Paulo", telefone: "" }, "telefone-invalido"],
  ])("recusa %o", async (pedido, erro) => {
    const { criar } = await preparar();

    const resposta = await criar(pedido);

    expect(resposta.statusCode).toBe(422);
    expect(resposta.json()).toEqual({ erro });
  });

  it("recusa o barbeiro e quem nao tem sessao", async () => {
    const { barbearia, criar } = await preparar();
    const barbeiro = await liberarConta(repositorio, barbearia.id, "barbeiro", barbearia.rafael);
    const pedido = { nome: "Paulo", telefone: novoTelefone() };

    expect((await criar(pedido, barbeiro.token)).statusCode).toBe(403);
    expect((await app.inject({ method: "POST", url: "/api/fichas", payload: pedido })).statusCode).toBe(401);
  });
});
