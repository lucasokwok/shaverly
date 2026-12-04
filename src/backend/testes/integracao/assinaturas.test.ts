import { randomInt, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { criarApp } from "../../casca/app.js";
import { criarBanco } from "../../casca/banco.js";
import { assinaturas, fichasDeClientes } from "../../casca/esquema.js";
import { criarGatewayFalso } from "../../casca/gateway-falso.js";
import { criarRepositorio } from "../../casca/repositorio.js";
import type { GatewayDePagamento } from "../../nucleo/gateway-de-pagamento.js";
import { criarBarbeariaDeTeste } from "./apoio.js";
import { assinar, comSessao, SEM_LOGIN, verificarToken } from "./sessao.js";

const urlDoBanco = process.env.DATABASE_URL;
if (!urlDoBanco) throw new Error("Defina DATABASE_URL (veja .env.example)");

const banco = criarBanco(urlDoBanco);
const repositorio = criarRepositorio(banco);
const montar = (gateway: GatewayDePagamento | null) =>
  criarApp({
    banco,
    repositorio,
    verificarToken,
    gateway,
    urlDoLogin: SEM_LOGIN,
    relogio: () => new Date("2026-11-28T12:00:00Z"),
  });
const app = montar(criarGatewayFalso());

afterAll(() => banco.encerrar());

async function cenario(deApp = app) {
  const barbearia = await criarBarbeariaDeTeste(banco);
  const planoId = await repositorio.criarPlano(barbearia.id, {
    nome: "Familia",
    descricao: "",
    precoCentavos: 15000,
    servicos: [{ servicoId: barbearia.corte, cotaTitular: 3, cotaDependentes: 3 }],
  });
  const telefone = `119${String(randomInt(1e8)).padStart(8, "0")}`;
  const token = await assinar(randomUUID(), { email: `${randomUUID()}@cliente.example` });
  const conta = comSessao(deApp, token);
  await conta.inject({ method: "POST", url: "/api/clientes", payload: { nome: "Ana", telefone } });
  const base = `/api/barbearias/${barbearia.id}`;
  return {
    barbearia,
    planoId,
    telefone,
    assinar: (id = planoId) =>
      conta.inject({ method: "POST", url: `${base}/assinaturas`, payload: { planoId: id } }),
    consultar: () => conta.inject({ method: "GET", url: `${base}/assinatura` }),
    gravadas: () => banco.db.$count(assinaturas, eq(assinaturas.barbeariaId, barbearia.id)),
  };
}

describe("assinatura de um plano (RF-080, RF-082)", () => {
  it("fica pendente, com o preco do plano, e liga a ficha a conta", async () => {
    const { assinar, consultar, planoId, telefone } = await cenario();
    expect((await consultar()).json()).toEqual({ assinatura: null });

    const resposta = await assinar();

    expect(resposta.statusCode).toBe(201);
    const { urlDePagamento } = resposta.json();
    expect(urlDePagamento).toBeTruthy();
    expect((await consultar()).json().assinatura).toMatchObject({
      planoId,
      plano: "Familia",
      precoCentavos: 15000,
      situacao: "pendente",
      urlDePagamento,
    });
    const [ficha] = await banco.db
      .select()
      .from(fichasDeClientes)
      .where(eq(fichasDeClientes.telefone, telefone));
    expect(ficha?.contaDeClienteId).toBeTruthy();
  });

  it("aceita uma so em andamento, mesmo em pedidos simultaneos", async () => {
    const { assinar, gravadas } = await cenario();

    const respostas = await Promise.all([assinar(), assinar(), assinar()]);

    expect(respostas.map((r) => r.statusCode).sort()).toEqual([201, 422, 422]);
    expect((await assinar()).json()).toEqual({ erro: "assinatura-em-andamento" });
    expect(await gravadas()).toBe(1);
  });

  it("recusa o plano de outra barbearia", async () => {
    const { assinar } = await cenario();
    const outra = await cenario();

    const resposta = await assinar(outra.planoId);

    expect(resposta.json()).toEqual({ erro: "plano-nao-encontrado" });
  });

  it.each([
    ["sem gateway", null, 503],
    [
      "com o gateway falhando",
      { iniciarAssinatura: () => Promise.reject(new Error("fora do ar")) },
      502,
    ],
  ])("nao grava nada %s", async (_caso, gateway, status) => {
    const { assinar, gravadas } = await cenario(montar(gateway));

    const resposta = await assinar();

    expect(resposta.statusCode).toBe(status);
    expect(resposta.json()).toEqual({ erro: "pagamento-indisponivel" });
    expect(await gravadas()).toBe(0);
  });
});
