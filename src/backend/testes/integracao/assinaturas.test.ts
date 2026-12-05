import { randomInt, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { criarApp } from "../../casca/app.js";
import { criarBanco } from "../../casca/banco.js";
import { assinaturas, barbearias, fichasDeClientes } from "../../casca/esquema.js";
import { criarGatewayAsaas } from "../../casca/gateway-asaas.js";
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
    simular: (id: string, resultado: string) =>
      conta.inject({ method: "POST", url: `${base}/assinaturas/${id}/simulacao`, payload: { resultado } }),
    abandonar: (id: string) =>
      conta.inject({ method: "POST", url: `${base}/assinaturas/${id}/abandono` }),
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

  it("entrega ao gateway a carteira da barbearia, e avisa se ele recusar o abandono", async () => {
    const carteiras: (string | null)[] = [];
    const falso = criarGatewayFalso();
    const { barbearia, assinar, abandonar } = await cenario(
      montar({
        ...falso,
        iniciarAssinatura: (pedido) => {
          carteiras.push(pedido.carteira);
          return falso.iniciarAssinatura(pedido);
        },
        cancelarAssinatura: () => Promise.reject(new Error("recusado")),
      }),
    );
    await banco.db
      .update(barbearias)
      .set({ carteiraNoGateway: "carteira-1" })
      .where(eq(barbearias.id, barbearia.id));

    const { id } = (await assinar()).json();
    const resposta = await abandonar(id);

    expect(carteiras).toEqual(["carteira-1"]);
    expect(resposta.statusCode).toBe(502);
    expect(resposta.json()).toEqual({ erro: "pagamento-indisponivel" });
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
      { ...criarGatewayFalso(), iniciarAssinatura: () => Promise.reject(new Error("fora do ar")) },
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

describe("resultado do pagamento e abandono (RF-082, RF-083)", () => {
  const situacao = async (consultar: Awaited<ReturnType<typeof cenario>>["consultar"]) =>
    (await consultar()).json().assinatura;

  it("a recusa mantem pendente, a confirmacao ativa com o ciclo e a nova recusa atrasa", async () => {
    const { assinar, consultar, simular } = await cenario();
    const { id } = (await assinar()).json();

    await simular(id, "recusado");
    expect(await situacao(consultar)).toMatchObject({ situacao: "pendente", cicloFim: null });

    expect((await simular(id, "confirmado")).statusCode).toBe(204);
    expect(await situacao(consultar)).toMatchObject({ situacao: "ativa", cicloFim: "2026-12-28T12:00:00.000Z" });

    await simular(id, "recusado");
    expect(await situacao(consultar)).toMatchObject({ situacao: "em-atraso" });
  });

  it("abandona a pendente e permite assinar de novo, mas nao abandona a ativa", async () => {
    const { assinar, abandonar, simular } = await cenario();
    const primeira = (await assinar()).json().id;

    expect((await abandonar(primeira)).statusCode).toBe(204);
    const segunda = (await assinar()).json().id;
    await simular(segunda, "confirmado");

    expect((await abandonar(segunda)).json()).toEqual({ erro: "assinatura-nao-pendente" });
  });

  it("nao encontra a assinatura de outro cliente", async () => {
    const dono = await cenario();
    const outro = await cenario();
    const { id } = (await dono.assinar()).json();

    expect((await outro.simular(id, "confirmado")).statusCode).toBe(404);
    expect((await outro.abandonar(id)).statusCode).toBe(404);
  });

  it("nao simula quando o gateway nao e simulado", async () => {
    const real = { ...criarGatewayFalso(), simularPagamento: undefined };
    const { assinar, simular } = await cenario(montar(real));
    const { id } = (await assinar()).json();

    expect((await simular(id, "confirmado")).statusCode).toBe(404);
  });
});

describe("webhook do Asaas (RF-018)", () => {
  const senha = "senha-do-webhook-de-teste-com-32-letras";
  const checkoutId = randomUUID();
  const asaas = criarGatewayAsaas({
    chave: "chave",
    urlDoSite: "https://site.teste",
    taxaPercentual: 10,
    senhaDoWebhook: senha,
    relogio: () => new Date("2026-11-28T12:00:00Z"),
    buscar: async () => Response.json({ id: checkoutId, link: "https://asaas.teste/c" }),
  });
  const doAsaas = montar(asaas);
  const avisar = (corpo: object, token = senha, deApp = doAsaas) =>
    deApp.inject({
      method: "POST",
      url: "/api/gateway/eventos",
      headers: { "asaas-access-token": token },
      payload: corpo,
    });

  it("ativa a assinatura sem login, somente com a senha", async () => {
    const { barbearia, assinar, consultar } = await cenario(doAsaas);
    await banco.db
      .update(barbearias)
      .set({ carteiraNoGateway: "carteira" })
      .where(eq(barbearias.id, barbearia.id));
    await assinar();
    const aviso = {
      event: "PAYMENT_CONFIRMED",
      payment: { checkoutSession: checkoutId, dueDate: "2026-11-28" },
    };

    expect((await avisar(aviso, "errada")).statusCode).toBe(401);
    expect((await consultar()).json().assinatura.situacao).toBe("pendente");
    expect((await avisar(aviso)).statusCode).toBe(200);

    expect((await consultar()).json().assinatura).toMatchObject({
      situacao: "ativa",
      cicloFim: "2026-12-28T12:00:00.000Z",
    });
  });

  it("aceita o aviso de uma cobranca desconhecida, e nao existe sem gateway que o leia", async () => {
    const aviso = { event: "CHECKOUT_EXPIRED", checkout: { id: randomUUID() } };

    expect((await avisar(aviso)).statusCode).toBe(200);
    expect((await avisar(aviso, senha, app)).statusCode).toBe(404);
  });
});
