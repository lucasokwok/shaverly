import { randomUUID } from "node:crypto";
import type { InjectOptions } from "fastify";
import { generateKeyPair } from "jose";
import { afterAll, describe, expect, it } from "vitest";
import { criarApp } from "../../casca/app.js";
import { criarVerificador } from "../../casca/autenticacao.js";
import { criarBanco } from "../../casca/banco.js";
import { criarRepositorio } from "../../casca/repositorio.js";
import { criarBarbeariaDeTeste } from "./apoio.js";
import {
  assinar,
  comSessao,
  EMISSOR,
  liberarConta,
  SEM_LOGIN,
  verificarToken,
} from "./sessao.js";

const urlDoBanco = process.env.DATABASE_URL;
if (!urlDoBanco) throw new Error("Defina DATABASE_URL (veja .env.example)");

const banco = criarBanco(urlDoBanco);
const repositorio = criarRepositorio(banco);
const relogio = () => new Date("2026-11-28T12:00:00Z");
const dependencias = { banco, repositorio, relogio, urlDoLogin: SEM_LOGIN };
const app = criarApp({ ...dependencias, verificarToken });

afterAll(() => banco.encerrar());

// Uma barbearia com um atendimento de cada profissional no mesmo dia.
async function preparar() {
  const barbearia = await criarBarbeariaDeTeste(banco);
  const dono = await liberarConta(repositorio, barbearia.id);
  const barbeiro = await liberarConta(repositorio, barbearia.id, "barbeiro", barbearia.rafael);
  const pedido = {
    telefone: "11999990000",
    nome: "Carlos",
    paraDependente: false,
    nomeDoDependente: "",
    servicoId: barbearia.corte,
    profissionalId: barbearia.rafael,
    inicio: "2026-12-01T14:30",
  };
  const comoDono = comSessao(app, dono.token);
  const agendar = async (mudancas: Partial<typeof pedido>) =>
    (
      await comoDono.inject({
        method: "POST",
        url: "/api/agendamentos",
        payload: { ...pedido, ...mudancas },
      })
    ).json().id as string;

  return {
    barbearia,
    dono,
    barbeiro,
    pedido,
    doRafael: await agendar({}),
    doMarcos: await agendar({
      telefone: "11988880000",
      nome: "Bruno",
      profissionalId: barbearia.marcos,
    }),
  };
}

type Cenario = Awaited<ReturnType<typeof preparar>>;

const agenda = (token: string, query: Record<string, string> = {}) =>
  comSessao(app, token).inject({
    method: "GET",
    url: "/api/agendamentos",
    query: { data: "2026-12-01", ...query },
  });

const alterar = (token: string, id: string) =>
  comSessao(app, token).inject({
    method: "POST",
    url: `/api/agendamentos/${id}/situacao`,
    payload: { situacao: "cancelado" },
  });

// Uma chamada valida para cada rota da barbearia.
function rotas({ barbearia, pedido, doRafael }: Cenario) {
  const { servicoId, profissionalId, telefone, inicio } = pedido;
  const doBalcao: InjectOptions[] = [
    { method: "GET", url: "/api/catalogo" },
    {
      method: "GET",
      url: "/api/horarios",
      query: { servicoId, profissionalId, data: "2026-12-02" },
    },
    { method: "GET", url: "/api/cadastro", query: { telefone } },
    { method: "GET", url: "/api/fichas", query: { telefone } },
    { method: "GET", url: "/api/conflito", query: { telefone, servicoId, profissionalId, inicio } },
    { method: "GET", url: "/api/historico", query: { telefone } },
    {
      method: "POST",
      url: "/api/agendamentos",
      payload: { ...pedido, profissionalId: barbearia.marcos, inicio: "2026-12-02T10:00" },
    },
  ];
  const doBarbeiro: InjectOptions[] = [
    { method: "GET", url: "/api/sessao" },
    { method: "GET", url: "/api/agendamentos" },
    {
      method: "POST",
      url: `/api/agendamentos/${doRafael}/situacao`,
      payload: { situacao: "cancelado" },
    },
  ];
  return { doBalcao, doBarbeiro, todas: [...doBalcao, ...doBarbeiro] };
}

describe("sem sessao valida", () => {
  it("recusa todas as rotas da barbearia sem revelar dados", async () => {
    const cenario = await preparar();

    for (const rota of rotas(cenario).todas) {
      const resposta = await app.inject(rota);

      expect(resposta.statusCode, `${rota.method} ${String(rota.url)}`).toBe(401);
      expect(resposta.json()).toEqual({ erro: "sessao-invalida" });
    }
    expect((await agenda(cenario.dono.token)).json().agendamentos).toMatchObject([
      { situacao: "agendado" },
      { situacao: "agendado" },
    ]);
  });

  it.each([
    ["alterado", async (id: string) => `${await assinar(id)}x`],
    ["expirado", (id: string) => assinar(id, { validade: -1 })],
    ["sem validade", (id: string) => assinar(id, { validade: null })],
    ["de outro emissor", (id: string) => assinar(id, { emissor: "https://outro.example" })],
    ["para outro publico", (id: string) => assinar(id, { publico: "https://outro.example" })],
    [
      "assinado por outra chave",
      async (id: string) =>
        assinar(id, { chave: (await generateKeyPair("EdDSA")).privateKey }),
    ],
    ["que nao e um token", async () => "qualquer-coisa"],
  ])("recusa um token %s", async (_caso, criarToken) => {
    const { dono } = await preparar();

    const resposta = await agenda(await criarToken(dono.contaId));

    expect(resposta.statusCode).toBe(401);
  });

  it("responde 503 quando as chaves publicas nao podem ser lidas", async () => {
    const semChaves = criarApp({
      ...dependencias,
      verificarToken: criarVerificador({
        chaves: async () => {
          throw new TypeError("fetch failed");
        },
        emissor: EMISSOR,
        publico: EMISSOR,
      }),
    });

    const resposta = await comSessao(semChaves, await assinar(randomUUID())).inject({
      method: "GET",
      url: "/api/sessao",
    });

    expect(resposta.statusCode).toBe(503);
    expect(resposta.json()).toEqual({ erro: "login-indisponivel" });
  });
});

describe("liberacao de acesso", () => {
  // A sessao fica de fora: sem liberacao, a conta pode completar o cadastro de cliente (RD-019).
  it("recusa nas rotas da equipe uma conta sem liberacao", async () => {
    const cenario = await preparar();
    const estranha = comSessao(app, await assinar(randomUUID()));

    for (const rota of rotas(cenario).todas.filter((r) => r.url !== "/api/sessao")) {
      const resposta = await estranha.inject(rota);

      expect(resposta.statusCode, `${rota.method} ${String(rota.url)}`).toBe(403);
      expect(resposta.json()).toEqual({ erro: "sem-acesso" });
    }
  });

  it("recusa o pedido seguinte a retirada, com o mesmo token", async () => {
    const { dono } = await preparar();
    expect((await agenda(dono.token)).statusCode).toBe(200);

    expect(await repositorio.retirarLiberacao(dono.email)).toBe(true);

    expect((await agenda(dono.token)).statusCode).toBe(403);
  });

  it("informa quando nao havia liberacao a retirar", async () => {
    expect(await repositorio.retirarLiberacao("ninguem@shaverly.example")).toBe(false);
  });

  it("substitui a liberacao anterior do mesmo e-mail", async () => {
    const { barbearia, dono } = await preparar();
    const contaId = randomUUID();

    await repositorio.liberar({
      contaId,
      email: dono.email,
      barbeariaId: barbearia.id,
      perfil: "subconta",
      profissionalId: null,
    });

    expect((await agenda(dono.token)).statusCode).toBe(403);
    expect((await agenda(await assinar(contaId))).statusCode).toBe(200);
  });

  it("nao aceita barbeiro ligado a profissional de outra barbearia", async () => {
    const minha = await criarBarbeariaDeTeste(banco);
    const outra = await criarBarbeariaDeTeste(banco);

    await expect(
      liberarConta(repositorio, minha.id, "barbeiro", outra.rafael),
    ).rejects.toThrow();
  });
});

describe("perfis", () => {
  it("informa o perfil, o nome do profissional e a barbearia da sessao", async () => {
    const { barbearia, barbeiro } = await preparar();

    const resposta = await comSessao(app, barbeiro.token).inject({
      method: "GET",
      url: "/api/sessao",
    });

    expect(resposta.json()).toEqual({
      perfil: "barbeiro",
      profissionalId: barbearia.rafael,
      nome: "Rafael",
      barbearia: "Barbearia de teste",
    });
  });

  it("sem profissional, usa o nome da conta de login, se vier no token", async () => {
    const { barbearia } = await preparar();
    const { contaId } = await liberarConta(repositorio, barbearia.id, "subconta");
    const nomeCom = async (nome?: string) => {
      const token = await assinar(contaId, { nome });
      const resposta = await comSessao(app, token).inject({ method: "GET", url: "/api/sessao" });
      return resposta.json<{ nome: string | null }>().nome;
    };

    expect(await nomeCom(" Recepção ")).toBe("Recepção");
    expect(await nomeCom("  ")).toBeNull();
    expect(await nomeCom()).toBeNull();
  });

  it.each(["dono", "subconta"] as const)("%s usa todas as rotas", async (perfil) => {
    const cenario = await preparar();
    const conta = await liberarConta(repositorio, cenario.barbearia.id, perfil);

    for (const rota of rotas(cenario).todas) {
      const resposta = await comSessao(app, conta.token).inject(rota);

      expect(resposta.statusCode, `${rota.method} ${String(rota.url)}`).toBeLessThan(300);
    }
  });

  it("barbeiro nao agenda nem consulta cadastro ou historico", async () => {
    const cenario = await preparar();

    for (const rota of rotas(cenario).doBalcao) {
      const resposta = await comSessao(app, cenario.barbeiro.token).inject(rota);

      expect(resposta.statusCode, `${rota.method} ${String(rota.url)}`).toBe(403);
      expect(resposta.json()).toEqual({ erro: "acao-nao-permitida" });
    }
    expect((await agenda(cenario.dono.token, { data: "2026-12-02" })).json().agendamentos).toEqual(
      [],
    );
  });

  it("barbeiro ve somente a propria agenda, com o telefone", async () => {
    const { barbearia, barbeiro, doRafael } = await preparar();

    const resposta = await agenda(barbeiro.token, { profissionalId: barbearia.marcos });

    expect(resposta.json().agendamentos).toMatchObject([
      { id: doRafael, atendido: "Carlos", telefone: "11999990000", profissional: "Rafael" },
    ]);
    expect(resposta.json().agendamentos).toHaveLength(1);
  });

  it("barbeiro altera o proprio atendimento", async () => {
    const { barbeiro, doRafael } = await preparar();

    expect((await alterar(barbeiro.token, doRafael)).statusCode).toBe(204);
  });

  it("barbeiro nao altera o atendimento de um colega", async () => {
    const { dono, barbeiro, doMarcos } = await preparar();

    const resposta = await alterar(barbeiro.token, doMarcos);

    expect(resposta.statusCode).toBe(404);
    expect((await agenda(dono.token)).json().agendamentos).toContainEqual(
      expect.objectContaining({ id: doMarcos, situacao: "agendado" }),
    );
  });

  it("dono ligado a um profissional continua vendo todos", async () => {
    const { barbearia } = await preparar();
    const dono = await liberarConta(repositorio, barbearia.id, "dono", barbearia.rafael);

    expect((await agenda(dono.token)).json().agendamentos).toHaveLength(2);
  });
});

describe("duas barbearias", () => {
  it.each(["dono", "barbeiro"] as const)(
    "%s nao ve nem altera a outra, mesmo informando identificadores",
    async (perfil) => {
      const minha = await preparar();
      const outra = await preparar();
      const { token } = minha[perfil];

      const vista = await agenda(token, { barbeariaId: outra.barbearia.id });
      const alterada = await alterar(token, outra.doRafael);

      expect(vista.body).not.toContain(outra.doRafael);
      expect(vista.body).not.toContain(outra.doMarcos);
      expect(alterada.statusCode).toBe(404);
      expect((await agenda(outra.dono.token)).json().agendamentos).toMatchObject([
        { situacao: "agendado" },
        { situacao: "agendado" },
      ]);
    },
  );
});
