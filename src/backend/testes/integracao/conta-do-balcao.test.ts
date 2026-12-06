import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { criarApp } from "../../casca/app.js";
import { criarBanco } from "../../casca/banco.js";
import { acessosDaEquipe, barbearias } from "../../casca/esquema.js";
import { criarRepositorio } from "../../casca/repositorio.js";
import { criarBarbeariaDeTeste } from "./apoio.js";
import { contasEmMemoria, criarLoginFalso } from "./login-falso.js";
import { assinar, comSessao, liberarConta, SEM_LOGIN, verificarToken } from "./sessao.js";

const urlDoBanco = process.env.DATABASE_URL;
if (!urlDoBanco) throw new Error("Defina DATABASE_URL (veja .env.example)");

const banco = criarBanco(urlDoBanco);
const repositorio = criarRepositorio(banco);
const login = await criarLoginFalso(contasEmMemoria());
const recusador = await criarLoginFalso(() => ({ status: 500, corpo: { message: "falhou" } }));
const naoRespondeu = (url: string) =>
  criarApp({ banco, repositorio, verificarToken, urlDoLogin: url, relogio: () => new Date() });
const app = naoRespondeu(login.url);

// A tabela de contas e do Neon Auth, no mesmo banco. O banco local nao a tem: aqui vai um exemplo.
beforeAll(async () => {
  await banco.db.execute(sql`create schema if not exists neon_auth`);
  await banco.db.execute(sql`create table if not exists neon_auth."user" (email text not null)`);
});
afterEach(() => vi.restoreAllMocks());
afterAll(async () => {
  await login.encerrar();
  await recusador.encerrar();
  await banco.encerrar();
});

// O nome da barbearia vira o e-mail; um nome so de cada teste evita a disputa pelo mesmo e-mail.
async function cenario(nome = `Navalha${randomUUID().replaceAll("-", "")}`) {
  const barbearia = await criarBarbeariaDeTeste(banco);
  await banco.db.update(barbearias).set({ nome }).where(eq(barbearias.id, barbearia.id));
  const conta = await liberarConta(repositorio, barbearia.id);
  const dono = comSessao(app, conta.token);
  const gerar = (quem = dono) => quem.inject({ method: "POST", url: "/api/conta-do-balcao" });
  const consultar = (quem = dono) => quem.inject({ method: "GET", url: "/api/conta-do-balcao" });
  const emailEsperado = `balcao.${nome.toLowerCase()}@shaverly.com.br`;
  // A sessao da conta que o login falso cria para o e-mail.
  const entrar = async (email: string) => comSessao(app, await assinar(`id-de-${email}`, { email }));
  return { barbearia, dono, gerar, consultar, emailEsperado, entrar, nome };
}

describe("dono gera a conta do balcao (RD-027)", () => {
  it("recebe e-mail e senha, e a conta entra como subconta da barbearia, sem profissional", async () => {
    const { gerar, entrar, emailEsperado, barbearia } = await cenario();

    const resposta = await gerar();

    expect(resposta.statusCode).toBe(201);
    const { email, senha } = resposta.json();
    expect(email).toBe(emailEsperado);
    expect(senha).toMatch(/^[A-Za-z2-9]{8}$/);
    expect(resposta.headers["cache-control"]).toBe("no-store");
    const pedido = login.pedidos.at(-1)!;
    expect(pedido.caminho).toBe("/banco/auth/sign-up/email");
    expect(JSON.parse(pedido.corpo)).toEqual({ email, password: senha, name: "Balcão" });

    const sessao = await (await entrar(email)).inject({ method: "GET", url: "/api/sessao" });
    expect(sessao.json()).toMatchObject({ perfil: "subconta", profissionalId: null });
    const [acesso] = await banco.db
      .select()
      .from(acessosDaEquipe)
      .where(eq(acessosDaEquipe.email, email));
    expect(acesso).toMatchObject({ barbeariaId: barbearia.id, perfil: "subconta", profissionalId: null });
  });

  it("a conta gerada ve a agenda e agenda, sem Dashboard nem Financeiro (RF-064)", async () => {
    const { gerar, entrar } = await cenario();
    const { email } = (await gerar()).json();
    const balcao = await entrar(email);

    const status = async (url: string) => (await balcao.inject({ method: "GET", url })).statusCode;

    expect(await status("/api/catalogo")).toBe(200);
    expect(await status("/api/agendamentos")).toBe(200);
    expect(await status("/api/historico?telefone=11999990000")).not.toBe(403);
    expect(await status("/api/desempenho")).toBe(403);
    expect(await status("/api/financeiro")).toBe(403);
    expect(await status("/api/barbeiros")).toBe(403);
  });

  it("a senha nao fica no banco nem nos registros do servidor", async () => {
    const erros = vi.spyOn(console, "error").mockImplementation(() => {});
    const registros = vi.spyOn(console, "log").mockImplementation(() => {});
    const { gerar, consultar } = await cenario();

    const { email, senha } = (await gerar()).json();

    const [acesso] = await banco.db.select().from(acessosDaEquipe).where(eq(acessosDaEquipe.email, email));
    expect(JSON.stringify(acesso)).not.toContain(senha);
    expect(JSON.stringify([erros.mock.calls, registros.mock.calls])).not.toContain(senha);
    expect(JSON.stringify((await consultar()).json())).not.toContain(senha);
  });

  it("recusa a barbearia que ja tem subconta, mesmo a criada pelo comando, e nada e criado", async () => {
    const { barbearia, gerar, consultar } = await cenario();
    await liberarConta(repositorio, barbearia.id, "subconta");
    const antes = login.pedidos.length;

    const resposta = await gerar();

    expect(resposta.statusCode).toBe(409);
    expect(resposta.json()).toEqual({ erro: "conta-do-balcao-ja-existe" });
    expect(login.pedidos.length).toBe(antes);
    expect((await consultar()).json().email).toMatch(/@shaverly.example$/);
  });

  it("dois pedidos ao mesmo tempo geram uma conta so", async () => {
    const { gerar } = await cenario();
    const antes = login.pedidos.length;

    const respostas = await Promise.all([gerar(), gerar()]);

    expect(respostas.map((r) => r.statusCode).sort()).toEqual([201, 409]);
    expect(login.pedidos.length).toBe(antes + 1);
  });

  it("usa o proximo numero quando o e-mail ja e de outra conta", async () => {
    const { gerar, emailEsperado } = await cenario();
    const [antes, nome] = emailEsperado.split("@") as [string, string];
    await banco.db.execute(sql`insert into neon_auth."user" (email) values (${antes.toUpperCase() + "@" + nome})`);
    await banco.db.execute(sql`insert into neon_auth."user" (email) values (${antes + "2@" + nome})`);

    const { email } = (await gerar()).json();

    expect(email).toBe(`${antes}3@${nome}`);
  });

  it("outra barbearia com o mesmo nome fica com o numero seguinte", async () => {
    const primeira = await cenario("Mesmo Nome Ltda");
    const segunda = await cenario("Mesmo Nome Ltda");
    const a = (await primeira.gerar()).json().email as string;
    const b = (await segunda.gerar()).json().email as string;

    expect(a).toMatch(/^balcao\.mesmonomeltda\d*@shaverly\.com\.br$/);
    expect(b).not.toBe(a);
    expect(b).toMatch(/^balcao\.mesmonomeltda\d+@shaverly\.com\.br$/);
  });
});

describe("consulta da conta do balcao", () => {
  it("sem conta, nao ha e-mail; com conta, so o e-mail, nunca a senha", async () => {
    const { gerar, consultar } = await cenario();
    expect((await consultar()).json()).toEqual({ email: null });

    const { email } = (await gerar()).json();
    const consulta = await consultar();

    expect(consulta.statusCode).toBe(200);
    expect(consulta.json()).toEqual({ email });
    expect(consulta.headers["cache-control"]).toBe("no-store");
  });
});

describe("falha do login", () => {
  it.each([
    ["recusa o cadastro", recusador.url],
    ["nao responde", SEM_LOGIN],
  ])("quando o login %s, nao libera acesso nem devolve senha", async (_caso, url) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { barbearia, emailEsperado } = await cenario();
    const sem = naoRespondeu(url);
    const dono = comSessao(sem, (await liberarConta(repositorio, barbearia.id)).token);

    const resposta = await dono.inject({ method: "POST", url: "/api/conta-do-balcao" });

    expect(resposta.statusCode).toBe(502);
    expect(resposta.json()).toEqual({ erro: "login-indisponivel" });
    expect(resposta.body).not.toMatch(/senha/);
    const criados = await banco.db.$count(acessosDaEquipe, eq(acessosDaEquipe.email, emailEsperado));
    expect(criados).toBe(0);
    // Tentar de novo e possivel: nada ficou preso.
    const de_novo = await comSessao(app, (await liberarConta(repositorio, barbearia.id)).token).inject({
      method: "POST",
      url: "/api/conta-do-balcao",
    });
    expect(de_novo.statusCode).toBe(201);
  });
});

describe("quem pode", () => {
  it.each(["subconta", "barbeiro"] as const)("o perfil %s e recusado", async (perfil) => {
    const { barbearia, consultar, gerar } = await cenario();
    const outro = await liberarConta(
      repositorio,
      barbearia.id,
      perfil,
      perfil === "barbeiro" ? barbearia.rafael : null,
    );
    const quem = comSessao(app, outro.token);
    const antes = login.pedidos.length;

    expect((await gerar(quem)).statusCode).toBe(403);
    expect((await consultar(quem)).statusCode).toBe(403);
    expect(login.pedidos.length).toBe(antes);
  });

  it("sem sessao e recusado", async () => {
    const pedido = (method: "GET" | "POST") => app.inject({ method, url: "/api/conta-do-balcao" });
    expect((await pedido("POST")).statusCode).toBe(401);
    expect((await pedido("GET")).statusCode).toBe(401);
  });

  it("o dono so enxerga e altera a conta da propria barbearia", async () => {
    const a = await cenario();
    const b = await cenario();
    const contaDeA = (await a.gerar()).json().email as string;

    expect((await b.consultar()).json()).toEqual({ email: null });
    const deB = (await b.gerar()).json().email as string;

    expect(deB).not.toBe(contaDeA);
    expect((await a.consultar()).json()).toEqual({ email: contaDeA });
    expect((await b.consultar()).json()).toEqual({ email: deB });
  });
});
