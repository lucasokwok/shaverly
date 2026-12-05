import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { criarGatewayAsaas } from "../../casca/gateway-asaas.js";
import { testarContratoDoGateway } from "./contrato-do-gateway.js";

type Enviado = { metodo: string; url: string; chave: string | null; corpo: Record<string, unknown> };

const SENHA = "senha-do-webhook-de-teste-com-32-letras";

// A rede e a fronteira: o Asaas e substituido, com as respostas vistas no sandbox.
function criar(resposta?: () => Response) {
  const enviados: Enviado[] = [];
  const checkouts: string[] = [];
  const gateway = criarGatewayAsaas({
    chave: "chave-de-teste",
    urlDaApi: "https://asaas.teste/v3",
    urlDoSite: "https://site.teste",
    taxaPercentual: 10,
    senhaDoWebhook: SENHA,
    // 23h em Sao Paulo no dia 04, ja dia 05 em UTC.
    relogio: () => new Date("2026-12-05T02:00:00Z"),
    buscar: async (url, opcoes) => {
      enviados.push({
        metodo: opcoes?.method ?? "GET",
        url: String(url),
        chave: new Headers(opcoes?.headers).get("access_token"),
        corpo: JSON.parse(String(opcoes?.body ?? "{}")) as Record<string, unknown>,
      });
      if (resposta) return resposta();
      if (opcoes?.method === "DELETE") return Response.json({ deleted: true });
      if (opcoes?.method === "GET") {
        const data = checkouts.map((c) => ({ id: `sub_${c}`, checkoutSession: c }));
        return Response.json({ hasMore: false, data });
      }
      const id = randomUUID();
      checkouts.push(id);
      return Response.json({ id, link: `https://asaas.teste/checkout/${id}` });
    },
  });
  return { gateway, enviados };
}

testarContratoDoGateway("asaas", () => criar().gateway);

const pedido = { assinaturaId: "a1", nomeDoPlano: "Plano com um nome bem comprido demais", precoCentavos: 15050, carteira: "carteira-1" };

describe("gateway Asaas (RF-016, RF-017, RF-081)", () => {
  it("cria o checkout mensal no cartao, com o split da barbearia", async () => {
    const { gateway, enviados } = criar();

    await gateway.iniciarAssinatura(pedido);

    expect(enviados[0]).toMatchObject({ url: "https://asaas.teste/v3/checkouts", chave: "chave-de-teste" });
    expect(enviados[0]!.corpo).toMatchObject({
      billingTypes: ["CREDIT_CARD"],
      chargeTypes: ["RECURRENT"],
      externalReference: "a1",
      callback: { successUrl: "https://site.teste", cancelUrl: "https://site.teste", expiredUrl: "https://site.teste" },
      items: [{ name: "Plano com um nome bem comprido", quantity: 1, value: 150.5 }],
      subscription: { cycle: "MONTHLY", nextDueDate: "2026-12-04" },
      splits: [{ walletId: "carteira-1", percentageValue: 90 }],
    });
  });

  it("cancela o checkout pela referencia", async () => {
    const { gateway, enviados } = criar();

    await gateway.cancelarAssinatura("c1");

    expect(enviados[0]!.url).toBe("https://asaas.teste/v3/checkouts/c1/cancel");
  });

  // O filtro por checkout e ignorado pelo Asaas: a listagem traz as de todos.
  const pagina = (hasMore: boolean, ...data: object[]) => Response.json({ hasMore, data });
  const assinatura = (id: string, checkoutSession: string | null) => ({ id, checkoutSession });

  it("encerra somente a assinatura nascida do checkout, procurando nas paginas", async () => {
    const respostas = [
      pagina(true, assinatura("sub_outra", "c9"), assinatura("sub_manual", null)),
      pagina(false, assinatura("sub_certa", "c1")),
      Response.json({ deleted: true }),
    ];
    const { gateway, enviados } = criar(() => respostas.shift()!);

    await gateway.encerrarAssinatura("c1");

    expect(enviados.map((e) => `${e.metodo} ${e.url.replace("https://asaas.teste/v3", "")}`)).toEqual([
      "GET /subscriptions?limit=100&offset=0",
      "GET /subscriptions?limit=100&offset=100",
      "DELETE /subscriptions/sub_certa",
    ]);
  });

  it("falha sem excluir nada quando nao acha a assinatura", async () => {
    const { gateway, enviados } = criar(() => pagina(false, assinatura("sub_outra", "c9")));

    await expect(gateway.encerrarAssinatura("c1")).rejects.toThrow("nao encontrada");
    expect(enviados.map((e) => e.metodo)).toEqual(["GET"]);
  });

  it("recusa a barbearia sem carteira, sem chamar o Asaas", async () => {
    const { gateway, enviados } = criar();

    await expect(gateway.iniciarAssinatura({ ...pedido, carteira: null })).rejects.toThrow("carteira");
    expect(enviados).toEqual([]);
  });

  it("falha quando o Asaas recusa, sem repetir a chave na mensagem", async () => {
    const { gateway } = criar(() => Response.json({ errors: [{ code: "invalid_action" }] }, { status: 400 }));

    await expect(gateway.cancelarAssinatura("c1")).rejects.toThrow(/^Asaas respondeu 400: invalid_action$/);
  });
});

describe("avisos do Asaas (RF-018, RF-083)", () => {
  const interpretar = (corpo: unknown, senha: string | undefined = SENHA) =>
    criar().gateway.interpretarEvento!({ "asaas-access-token": senha }, corpo);
  const cobranca = (event: string) => ({ event, payment: { checkoutSession: "c1", dueDate: "2026-12-31" } });
  const doCiclo = { em: new Date("2026-12-31T12:00:00Z"), proximaCobranca: new Date("2027-01-31T12:00:00Z") };

  it.each([undefined, "", "outra"])("recusa a senha %s", (senha) => {
    expect(
      criar().gateway.interpretarEvento!({ "asaas-access-token": senha }, cobranca("PAYMENT_CONFIRMED")),
    ).toEqual({ tipo: "nao-autorizado" });
  });

  it.each([
    ["PAYMENT_CONFIRMED", "confirmado"],
    ["PAYMENT_RECEIVED", "confirmado"],
    ["PAYMENT_OVERDUE", "recusado"],
    ["PAYMENT_CREDIT_CARD_CAPTURE_REFUSED", "recusado"],
    ["PAYMENT_REPROVED_BY_RISK_ANALYSIS", "recusado"],
  ])("%s e um pagamento %s, no ciclo do vencimento", (event, resultado) => {
    expect(interpretar(cobranca(event))).toEqual({
      tipo: "pagamento",
      referencia: "c1",
      evento: { resultado, ...doCiclo },
    });
  });

  it.each(["CHECKOUT_EXPIRED", "CHECKOUT_CANCELED"])("%s encerra a cobranca", (event) => {
    expect(interpretar({ event, checkout: { id: "c1" } })).toEqual({ tipo: "encerrada", referencia: "c1" });
  });

  it.each([
    cobranca("PAYMENT_CREATED"),
    { event: "CHECKOUT_PAID", checkout: { id: "c1" } },
    { event: "PAYMENT_CONFIRMED", payment: { checkoutSession: null, dueDate: "2026-12-31" } },
    "texto",
  ])("ignora o que nao interessa", (corpo) => {
    expect(interpretar(corpo)).toEqual({ tipo: "ignorado" });
  });
});
