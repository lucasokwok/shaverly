import { afterAll, describe, expect, it } from "vitest";
import { criarBanco } from "../../casca/banco.js";
import { criarContas, type ContaParaCriar } from "../../casca/contas.js";
import { criarRepositorio } from "../../casca/repositorio.js";
import { criarBarbeariaDeTeste } from "./apoio.js";
import { contasEmMemoria, criarLoginFalso } from "./login-falso.js";

const urlDoBanco = process.env.DATABASE_URL;
if (!urlDoBanco) throw new Error("Defina DATABASE_URL (veja .env.example)");

const banco = criarBanco(urlDoBanco);
const repositorio = criarRepositorio(banco);

afterAll(() => banco.encerrar());

async function preparar(existentes: (email: string) => Record<string, string> = () => ({})) {
  const barbearia = await criarBarbeariaDeTeste(banco);
  // E-mails unicos por teste, pois o banco nao e limpo.
  const conta: ContaParaCriar = {
    email: `${barbearia.id}@shaverly.example`,
    senha: "senha-de-teste",
    nome: "Barbeiro",
    barbeariaId: barbearia.id,
    perfil: "barbeiro",
    profissionalId: barbearia.rafael,
  };
  const login = await criarLoginFalso(contasEmMemoria(existentes(conta.email)));
  const criar = () => criarContas({ urlDoLogin: login.url, repositorio, contas: [conta] });
  const acesso = () => repositorio.acessoDaConta(`id-de-${conta.email}`);
  return { barbearia, conta, login, criar, acesso };
}

describe("comando de contas", () => {
  it("cria a conta e a libera com o perfil, informando a origem local", async () => {
    const { barbearia, conta, login, criar, acesso } = await preparar();

    expect(await criar()).toEqual([{ email: conta.email, resultado: "liberada" }]);

    expect(await acesso()).toEqual({
      barbeariaId: barbearia.id,
      perfil: "barbeiro",
      profissionalId: barbearia.rafael,
    });
    expect(login.pedidos.map((p) => p.cabecalhos.origin)).toEqual([
      "http://localhost:5173",
      "http://localhost:5173",
    ]);
    await login.encerrar();
  });

  it("pode ser repetido, reaproveitando a conta existente", async () => {
    const { conta, login, criar, acesso } = await preparar();
    await criar();
    await repositorio.retirarLiberacao(conta.email);

    expect(await criar()).toEqual([{ email: conta.email, resultado: "liberada" }]);

    expect(await acesso()).not.toBeNull();
    await login.encerrar();
  });

  it("nao libera uma conta existente com outra senha", async () => {
    const { conta, login, criar, acesso } = await preparar((email) => ({
      [email]: "senha-de-outra-pessoa",
    }));

    expect(await criar()).toEqual([{ email: conta.email, resultado: "senha-nao-confere" }]);

    expect(await acesso()).toBeNull();
    await login.encerrar();
  });

  it("informa a falha do servico, sem tentar cadastrar nem liberar", async () => {
    const { conta, acesso, login } = await preparar();
    await login.encerrar();
    const recusando = await criarLoginFalso(() => ({ status: 403 }));

    const resultados = await criarContas({
      urlDoLogin: recusando.url,
      repositorio,
      contas: [conta],
    });

    expect(resultados).toEqual([{ email: conta.email, resultado: "falha-no-login-403" }]);
    expect(recusando.pedidos).toHaveLength(1);
    expect(await acesso()).toBeNull();
    await recusando.encerrar();
  });

  it("informa quando o servico nao pode ser alcancado, sem liberar", async () => {
    const { conta, acesso, login } = await preparar();
    await login.encerrar();

    const resultados = await criarContas({
      urlDoLogin: "http://127.0.0.1:1/auth",
      repositorio,
      contas: [conta],
    });

    expect(resultados).toEqual([{ email: conta.email, resultado: "login-inacessivel" }]);
    expect(await acesso()).toBeNull();
  });
});
