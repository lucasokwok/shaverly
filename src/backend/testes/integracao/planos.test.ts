import { randomInt, randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { criarApp } from "../../casca/app.js";
import { criarBanco } from "../../casca/banco.js";
import { criarGatewayFalso } from "../../casca/gateway-falso.js";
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

const comGateway = criarApp({
  banco,
  repositorio,
  verificarToken,
  urlDoLogin: SEM_LOGIN,
  gateway: criarGatewayFalso(),
  relogio: () => new Date("2026-11-28T12:00:00Z"),
});

afterAll(() => banco.encerrar());

async function barbeariaComDono() {
  const barbearia = await criarBarbeariaDeTeste(banco);
  const { token } = await liberarConta(repositorio, barbearia.id);
  return { barbearia, dono: comSessao(app, token) };
}

const familia = (servicoId: string) => ({
  nome: "Família",
  descricao: "Para a casa toda",
  precoCentavos: 15000,
  servicos: [{ servicoId, cotaTitular: 3, cotaDependentes: 3 }],
});
const criar = (payload: object) => ({ method: "POST" as const, url: "/api/planos", payload });
const listar = { method: "GET" as const, url: "/api/planos" };

describe("planos da barbearia (RF-078, RF-079)", () => {
  it("o dono cria um plano e o ve na lista, so na propria barbearia", async () => {
    const { barbearia, dono } = await barbeariaComDono();
    const outra = await barbeariaComDono();

    const resposta = await dono.inject(criar(familia(barbearia.corte)));

    expect(resposta.statusCode).toBe(201);
    expect((await dono.inject(listar)).json()).toEqual({
      planos: [
        {
          id: resposta.json().id,
          nome: "Família",
          descricao: "Para a casa toda",
          precoCentavos: 15000,
          desativado: false,
          servicos: [
            { servicoId: barbearia.corte, nome: "Corte", cotaTitular: 3, cotaDependentes: 3 },
          ],
        },
      ],
    });
    expect((await outra.dono.inject(listar)).json()).toEqual({ planos: [] });
  });

  it("lista os planos do menor para o maior preco", async () => {
    const { barbearia, dono } = await barbeariaComDono();
    for (const [nome, precoCentavos] of [["Basico", 9000], ["Avulso", 20000], ["Mini", 5000]]) {
      await dono.inject(criar({ ...familia(barbearia.corte), nome, precoCentavos }));
    }

    const { planos } = (await dono.inject(listar)).json() as { planos: { nome: string }[] };

    expect(planos.map((p) => p.nome)).toEqual(["Mini", "Basico", "Avulso"]);
  });

  it("recusa o servico de outra barbearia", async () => {
    const { dono } = await barbeariaComDono();
    const outra = await criarBarbeariaDeTeste(banco);

    const resposta = await dono.inject(criar(familia(outra.corte)));

    expect(resposta.statusCode).toBe(422);
    expect(resposta.json()).toEqual({ erro: "servico-nao-encontrado" });
  });

  it("recusa a entrada malformada", async () => {
    const { barbearia, dono } = await barbeariaComDono();
    const plano = familia(barbearia.corte);

    const resposta = await dono.inject(criar({ ...plano, precoCentavos: 10.5 }));

    expect(resposta.statusCode).toBe(400);
  });

  it("recusa a conta sem acesso da equipe", async () => {
    const conta = comSessao(app, await assinar("sem-liberacao"));

    expect((await conta.inject(listar)).statusCode).toBe(403);
  });

  it.each(["subconta", "barbeiro"] as const)("recusa o perfil %s", async (perfil) => {
    const barbearia = await criarBarbeariaDeTeste(banco);
    const profissionalId = perfil === "barbeiro" ? barbearia.rafael : null;
    const { token } = await liberarConta(repositorio, barbearia.id, perfil, profissionalId);
    const conta = comSessao(app, token);

    expect((await conta.inject(criar(familia(barbearia.corte)))).statusCode).toBe(403);
    expect((await conta.inject(listar)).statusCode).toBe(403);
  });
});

describe("planos vistos pelo cliente (RD-023)", () => {
  async function cliente() {
    const token = await assinar(randomUUID(), { email: `${randomUUID()}@cliente.example` });
    const conta = comSessao(app, token);
    const telefone = `119${String(randomInt(1e8)).padStart(8, "0")}`;
    await conta.inject({ method: "POST", url: "/api/clientes", payload: { nome: "Ana", telefone } });
    return conta;
  }
  const daBarbearia = (id: string) => ({ method: "GET" as const, url: `/api/barbearias/${id}/planos` });

  it("mostra so os planos da barbearia escolhida", async () => {
    const { barbearia, dono } = await barbeariaComDono();
    const outra = await barbeariaComDono();
    await dono.inject(criar(familia(barbearia.corte)));
    await outra.dono.inject(criar({ ...familia(outra.barbearia.corte), nome: "De outra" }));

    const resposta = await (await cliente()).inject(daBarbearia(barbearia.id));

    expect(resposta.statusCode).toBe(200);
    expect(resposta.json().planos).toEqual((await dono.inject(listar)).json().planos);
  });

  it("recusa a equipe, quem nao tem login e a barbearia que nao existe", async () => {
    const { barbearia, dono } = await barbeariaComDono();

    expect((await dono.inject(daBarbearia(barbearia.id))).statusCode).toBe(403);
    expect((await app.inject(daBarbearia(barbearia.id))).statusCode).toBe(401);
    expect((await (await cliente()).inject(daBarbearia(randomUUID()))).statusCode).toBe(404);
  });
});

describe("desativar e reativar planos (RF-078)", () => {
  const mudar = (id: string, acao: "desativacao" | "reativacao") => ({
    method: "POST" as const,
    url: `/api/planos/${id}/${acao}`,
  });

  async function comPlano() {
    const { barbearia, dono } = await barbeariaComDono();
    const { id } = (await dono.inject(criar(familia(barbearia.corte)))).json();
    const dosDono = async () => (await dono.inject(listar)).json().planos;
    return { barbearia, dono, id: id as string, dosDono };
  }

  async function doCliente(barbeariaId: string) {
    const token = await assinar(randomUUID(), { email: `${randomUUID()}@cliente.example` });
    const conta = comSessao(comGateway, token);
    const telefone = `119${String(randomInt(1e8)).padStart(8, "0")}`;
    await conta.inject({ method: "POST", url: "/api/clientes", payload: { nome: "Ana", telefone } });
    const base = `/api/barbearias/${barbeariaId}`;
    return {
      planos: async () => (await conta.inject({ method: "GET", url: `${base}/planos` })).json().planos,
      assinar: (planoId: string) =>
        conta.inject({ method: "POST", url: `${base}/assinaturas`, payload: { planoId } }),
      pagar: (id: string) =>
        conta.inject({
          method: "POST",
          url: `${base}/assinaturas/${id}/simulacao`,
          payload: { resultado: "confirmado" },
        }),
      minha: async () =>
        (await conta.inject({ method: "GET", url: `${base}/assinatura` })).json().assinatura,
    };
  }

  it("some para o cliente e recusa assinar, e volta igual ao reativar", async () => {
    const { barbearia, dono, id, dosDono } = await comPlano();
    const antes = await dosDono();
    const cliente = await doCliente(barbearia.id);

    expect((await dono.inject(mudar(id, "desativacao"))).statusCode).toBe(204);

    expect(await dosDono()).toEqual([{ ...antes[0], desativado: true }]);
    expect(await cliente.planos()).toEqual([]);
    expect((await cliente.assinar(id)).json()).toEqual({ erro: "plano-desativado" });

    expect((await dono.inject(mudar(id, "reativacao"))).statusCode).toBe(204);
    expect(await cliente.planos()).toEqual(antes);
    expect((await cliente.assinar(id)).statusCode).toBe(201);
  });

  it("nao afeta quem ja comecou a assinar: a pendente ainda pode ser paga", async () => {
    const { barbearia, dono, id } = await comPlano();
    const cliente = await doCliente(barbearia.id);
    const pendente = (await cliente.assinar(id)).json().id;
    await dono.inject(mudar(id, "desativacao"));

    expect((await cliente.pagar(pendente)).statusCode).toBe(204);

    expect(await cliente.minha()).toMatchObject({ situacao: "ativa", plano: "Família" });
  });

  it("nao encontra o plano de outra barbearia, e recusa quem nao e dono", async () => {
    const { barbearia, id, dosDono } = await comPlano();
    const outra = await barbeariaComDono();
    const { token } = await liberarConta(repositorio, barbearia.id, "subconta");

    expect((await outra.dono.inject(mudar(id, "desativacao"))).statusCode).toBe(404);
    expect((await comSessao(app, token).inject(mudar(id, "desativacao"))).statusCode).toBe(403);
    expect(await dosDono()).toMatchObject([{ desativado: false }]);
  });
});
