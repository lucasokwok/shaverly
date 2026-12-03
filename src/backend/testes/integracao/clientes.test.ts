import { randomInt, randomUUID } from "node:crypto";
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

// Uma conta nova no servico de login, ainda sem dados de cliente.
async function novaConta(email = `${randomUUID()}@cliente.example`) {
  return { email, token: await assinar(randomUUID(), { email }) };
}
const novoTelefone = () => `119${String(randomInt(1e8)).padStart(8, "0")}`;

const criarCliente = (token: string, payload: object) =>
  comSessao(app, token).inject({ method: "POST", url: "/api/clientes", payload });
const sessao = (token: string) => comSessao(app, token).inject({ method: "GET", url: "/api/sessao" });

describe("conta de cliente", () => {
  it("guarda nome e telefone e informa o perfil cliente", async () => {
    const { token } = await novaConta();

    const resposta = await criarCliente(token, { nome: " Ana Souza ", telefone: novoTelefone() });

    expect(resposta.statusCode).toBe(201);
    expect((await sessao(token)).json()).toEqual({ perfil: "cliente", nome: "Ana Souza" });
  });

  it("recusa telefone ou e-mail de outra conta, sem dizer qual (RF-072)", async () => {
    const telefone = novoTelefone();
    const primeira = await novaConta();
    await criarCliente(primeira.token, { nome: "Ana", telefone });

    const mesmoTelefone = await criarCliente((await novaConta()).token, { nome: "Bia", telefone });
    const mesmoEmail = await criarCliente((await novaConta(primeira.email)).token, {
      nome: "Bia",
      telefone: novoTelefone(),
    });

    for (const resposta of [mesmoTelefone, mesmoEmail]) {
      expect(resposta.statusCode).toBe(409);
      expect(resposta.json()).toEqual({ erro: "ja-cadastrado" });
    }
  });

  it("recusa nome vazio e telefone invalido", async () => {
    const { token } = await novaConta();

    const semNome = await criarCliente(token, { nome: " ", telefone: novoTelefone() });
    const semTelefone = await criarCliente(token, { nome: "Ana", telefone: "9999-0000" });

    expect(semNome.json()).toEqual({ erro: "nome-vazio" });
    expect(semTelefone.json()).toEqual({ erro: "telefone-invalido" });
    expect((await sessao(token)).json()).toEqual({ perfil: "sem-dados" });
  });

  it("usa o e-mail do token, e recusa o token sem e-mail", async () => {
    const token = await assinar(randomUUID());

    const resposta = await criarCliente(token, { nome: "Ana", telefone: novoTelefone() });

    expect(resposta.statusCode).toBe(400);
    expect(resposta.json()).toEqual({ erro: "token-sem-email" });
  });

  it("exige sessao", async () => {
    const resposta = await app.inject({ method: "POST", url: "/api/clientes", payload: {} });

    expect(resposta.statusCode).toBe(401);
  });

  // Equipe usando a mesma conta como cliente fica para depois (RD-019).
  it("nao cria conta de cliente para uma conta da equipe", async () => {
    const barbearia = await criarBarbeariaDeTeste(banco);
    const dono = await liberarConta(repositorio, barbearia.id);

    const resposta = await criarCliente(dono.token, { nome: "Dono", telefone: novoTelefone() });

    expect(resposta.statusCode).toBe(403);
    expect(resposta.json()).toEqual({ erro: "conta-da-equipe" });
  });

  // A conta criada no login cuja gravacao de nome e telefone falhou (RF-072, altera a RF-067).
  it("informa a conta sem liberacao e sem dados, para completar o cadastro", async () => {
    const { token } = await novaConta();

    const resposta = await sessao(token);

    expect(resposta.statusCode).toBe(200);
    expect(resposta.json()).toEqual({ perfil: "sem-dados" });
  });

  it("deixa virar cliente quem teve a liberacao da equipe retirada (RD-019)", async () => {
    const barbearia = await criarBarbeariaDeTeste(banco);
    const { contaId, email } = await liberarConta(repositorio, barbearia.id);
    await repositorio.retirarLiberacao(email);
    const ex = { token: await assinar(contaId, { email }) };

    expect((await sessao(ex.token)).json()).toEqual({ perfil: "sem-dados" });
    const criada = await criarCliente(ex.token, { nome: "Ex-barbeiro", telefone: novoTelefone() });

    expect(criada.statusCode).toBe(201);
    const agenda = await comSessao(app, ex.token).inject({ method: "GET", url: "/api/agendamentos" });
    expect(agenda.statusCode).toBe(403);
  });

  it("cliente nao usa as rotas da equipe", async () => {
    const barbearia = await criarBarbeariaDeTeste(banco);
    const { token } = await novaConta();
    await criarCliente(token, { nome: "Ana", telefone: novoTelefone() });

    for (const url of ["/api/agendamentos?data=2026-12-01", "/api/catalogo", "/api/historico"]) {
      const resposta = await comSessao(app, token).inject({ method: "GET", url });
      expect(resposta.statusCode, url).toBe(403);
    }
    const agendar = await comSessao(app, token).inject({
      method: "POST",
      url: "/api/agendamentos",
      payload: { profissionalId: barbearia.rafael },
    });
    expect(agendar.statusCode).toBe(403);
  });
});

// Rota aberta, chamada antes de criar a conta no login (RF-072).
describe("conferencia antes de criar a conta", () => {
  const conferir = (payload: object) =>
    app.inject({ method: "POST", url: "/api/clientes/conferencia", payload });
  const novoEmail = () => `${randomUUID()}@cliente.example`;

  it("responde que estao livres, sem pedir login", async () => {
    const resposta = await conferir({ email: novoEmail(), telefone: novoTelefone() });

    expect(resposta.statusCode).toBe(204);
  });

  it("recusa, sem dizer qual, o telefone ou o e-mail de outra conta", async () => {
    const telefone = novoTelefone();
    const { email, token } = await novaConta();
    await criarCliente(token, { nome: "Ana", telefone });
    const formatado = `(${telefone.slice(0, 2)}) ${telefone.slice(2, 7)}-${telefone.slice(7)}`;

    const mesmoTelefone = await conferir({ email: novoEmail(), telefone: formatado });
    const mesmoEmail = await conferir({ email: ` ${email.toUpperCase()} `, telefone: novoTelefone() });

    for (const resposta of [mesmoTelefone, mesmoEmail]) {
      expect(resposta.statusCode).toBe(409);
      expect(resposta.json()).toEqual({ erro: "ja-cadastrado" });
    }
  });

  it("recusa o e-mail de uma conta da equipe", async () => {
    const barbearia = await criarBarbeariaDeTeste(banco);
    const { email } = await liberarConta(repositorio, barbearia.id, "barbeiro", barbearia.rafael);

    const resposta = await conferir({ email, telefone: novoTelefone() });

    expect(resposta.statusCode).toBe(409);
    expect(resposta.json()).toEqual({ erro: "ja-cadastrado" });
  });

  it("recusa o telefone invalido e a entrada malformada", async () => {
    const semTelefone = await conferir({ email: novoEmail(), telefone: "9999-0000" });
    const semEmail = await conferir({ email: "nao-e-email", telefone: novoTelefone() });

    expect(semTelefone.json()).toEqual({ erro: "telefone-invalido" });
    expect(semEmail.statusCode).toBe(400);
  });
});
