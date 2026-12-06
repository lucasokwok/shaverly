import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { criarApp } from "../../casca/app.js";
import { criarBanco } from "../../casca/banco.js";
import { criarRepositorio } from "../../casca/repositorio.js";
import { criarBarbeariaDeTeste } from "./apoio.js";
import { contasEmMemoria, criarLoginFalso } from "./login-falso.js";
import { assinar, comSessao, liberarConta, verificarToken } from "./sessao.js";

const urlDoBanco = process.env.DATABASE_URL;
if (!urlDoBanco) throw new Error("Defina DATABASE_URL (veja .env.example)");

const banco = criarBanco(urlDoBanco);
const repositorio = criarRepositorio(banco);
const antigo = `antigo-${randomUUID()}@exemplo.com`;
const login = await criarLoginFalso(contasEmMemoria({ [antigo]: "senha-de-antes" }));
const app = criarApp({ banco, repositorio, verificarToken, urlDoLogin: login.url, relogio: () => new Date() });
// A tabela de contas e do Neon Auth, no mesmo banco. O banco local nao a tem: aqui vai um exemplo.
beforeAll(async () => {
  await banco.db.execute(sql`create schema if not exists neon_auth`);
  await banco.db.execute(sql`create table if not exists neon_auth."user" (email text not null)`);
});
afterAll(async () => {
  await login.encerrar();
  await banco.encerrar();
});

const novoEmail = () => `barbeiro-${randomUUID()}@exemplo.com`;
const ORIGEM = "https://site.teste";

async function cenario() {
  const barbearia = await criarBarbeariaDeTeste(banco);
  const conta = await liberarConta(repositorio, barbearia.id);
  const dono = comSessao(app, conta.token);
  const convidar = (email: string, id = barbearia.rafael, quem = dono) =>
    quem.inject({ method: "PUT", url: `/api/barbeiros/${id}/convite`, payload: { email } });
  const cancelar = (id = barbearia.rafael) =>
    dono.inject({ method: "DELETE", url: `/api/barbeiros/${id}/convite` });
  const aceitar = (email: string, senha = "senha-bem-longa") =>
    app.inject({
      method: "POST",
      url: "/api/convites/aceite",
      headers: { origin: ORIGEM },
      payload: { email, senha },
    });
  const barbeiro = async (id = barbearia.rafael) =>
    (await dono.inject({ method: "GET", url: "/api/barbeiros" }))
      .json()
      .barbeiros.find((b: { id: string }) => b.id === id);
  // A sessao da conta que o login falso cria para o e-mail.
  const entrar = async (email: string) => comSessao(app, await assinar(`id-de-${email}`, { email }));
  return { barbearia, dono, emailDoDono: conta.email, convidar, cancelar, aceitar, barbeiro, entrar };
}

describe("convite pelo dono (RD-026)", () => {
  it("fica pendente, pode ser trocado e cancelado", async () => {
    const { convidar, cancelar, barbeiro } = await cenario();
    const [primeiro, segundo] = [novoEmail(), novoEmail()];

    expect((await convidar(primeiro.toUpperCase())).statusCode).toBe(204);
    expect(await barbeiro()).toMatchObject({ convite: primeiro, temAcesso: false });
    expect((await convidar(segundo)).statusCode).toBe(204);
    expect(await barbeiro()).toMatchObject({ convite: segundo });
    expect((await cancelar()).statusCode).toBe(204);
    expect(await barbeiro()).toMatchObject({ convite: null });
  });

  it("recusa o e-mail de cliente, de equipe ou de outro convite, em qualquer barbearia", async () => {
    const { convidar, emailDoDono, barbearia } = await cenario();
    const outra = await cenario();
    const convidado = novoEmail();
    await outra.convidar(convidado);
    const deCliente = novoEmail();
    const cliente = comSessao(app, await assinar(randomUUID(), { email: deCliente }));
    await cliente.inject({
      method: "POST",
      url: "/api/clientes",
      payload: { nome: "Ana", telefone: `119${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}` },
    });

    for (const email of [emailDoDono, convidado, deCliente]) {
      expect((await convidar(email)).json()).toEqual({ erro: "email-ja-usado" });
    }
    expect((await convidar("sem-arroba")).json()).toEqual({ erro: "email-invalido" });
    // O proprio convite pode ser confirmado de novo.
    const meu = novoEmail();
    await convidar(meu);
    expect((await convidar(meu, barbearia.rafael)).statusCode).toBe(204);
  });

  it("recusa o e-mail que so existe no login, com outras maiusculas", async () => {
    const { convidar } = await cenario();
    const email = novoEmail();
    await banco.db.execute(sql`insert into neon_auth."user" (email) values (${email.toUpperCase()})`);

    expect((await convidar(email)).json()).toEqual({ erro: "email-ja-usado" });
  });

  it("nao convida o barbeiro de outra barbearia, e so o dono convida", async () => {
    const { barbearia, convidar } = await cenario();
    const outra = await cenario();
    const { token } = await liberarConta(repositorio, barbearia.id, "subconta");

    expect((await convidar(novoEmail(), outra.barbearia.rafael)).statusCode).toBe(404);
    expect((await convidar(novoEmail(), barbearia.rafael, comSessao(app, token))).statusCode).toBe(403);
  });
});

describe("aceite do convite (RD-026)", () => {
  it("cria a conta no login com a origem do pedido e libera o acesso de barbeiro", async () => {
    const { convidar, aceitar, barbeiro, entrar, barbearia } = await cenario();
    const email = novoEmail();
    await convidar(email);

    const resposta = await aceitar(email.toUpperCase());

    expect(resposta.statusCode).toBe(201);
    const pedido = login.pedidos.at(-1)!;
    expect(pedido.caminho).toBe("/banco/auth/sign-up/email");
    expect(pedido.cabecalhos.origin).toBe(ORIGEM);
    expect(JSON.parse(pedido.corpo)).toEqual({ email, password: "senha-bem-longa", name: "Rafael" });
    const sessao = await (await entrar(email)).inject({ method: "GET", url: "/api/sessao" });
    expect(sessao.json()).toMatchObject({ perfil: "barbeiro", profissionalId: barbearia.rafael });
    expect(await barbeiro()).toMatchObject({ temAcesso: true, convite: null });
    expect((await convidar(novoEmail())).json()).toEqual({ erro: "barbeiro-com-acesso" });
  });

  it("nao da acesso a conta que ja existia no login", async () => {
    const { convidar, aceitar, barbeiro, entrar } = await cenario();
    expect((await convidar(antigo)).statusCode).toBe(204);

    const resposta = await aceitar(antigo);

    expect(resposta.json()).toEqual({ erro: "convite-nao-aceito" });
    expect(await barbeiro()).toMatchObject({ temAcesso: false, convite: antigo });
    const sessao = await (await entrar(antigo)).inject({ method: "GET", url: "/api/sessao" });
    expect(sessao.json()).toEqual({ perfil: "sem-dados" });
  });

  it("sem convite nao cria conta, e a senha curta e recusada", async () => {
    const { convidar, aceitar } = await cenario();
    const antes = login.pedidos.length;
    const email = novoEmail();

    expect((await aceitar(email)).json()).toEqual({ erro: "convite-nao-aceito" });
    await convidar(email);
    expect((await aceitar(email, "curta")).statusCode).toBe(400);

    expect(login.pedidos.length).toBe(antes);
  });

  it("o e-mail convidado nao vira cliente, nem pelo cadastro do login", async () => {
    const { convidar } = await cenario();
    const email = novoEmail();
    await convidar(email);
    const antes = login.pedidos.length;

    const noLogin = await app.inject({
      method: "POST",
      url: "/api/auth/sign-up/email",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({ email: email.toUpperCase(), password: "senha-bem-longa", name: "X" }),
    });
    const conta = comSessao(app, await assinar(randomUUID(), { email }));
    const comoCliente = await conta.inject({
      method: "POST",
      url: "/api/clientes",
      payload: { nome: "Ana", telefone: `119${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}` },
    });

    expect(noLogin.statusCode).toBe(422);
    expect(login.pedidos.length).toBe(antes);
    expect(comoCliente.json()).toEqual({ erro: "ja-cadastrado" });
  });
});
