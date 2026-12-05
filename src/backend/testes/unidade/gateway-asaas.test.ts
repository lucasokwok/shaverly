import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { criarGatewayAsaas } from "../../casca/gateway-asaas.js";
import { testarContratoDoGateway } from "./contrato-do-gateway.js";

type Enviado = { url: string; chave: string | null; corpo: Record<string, unknown> };

// A rede e a fronteira: o Asaas e substituido, com as respostas vistas no sandbox.
function criar(resposta?: () => Response) {
  const enviados: Enviado[] = [];
  const gateway = criarGatewayAsaas({
    chave: "chave-de-teste",
    urlDaApi: "https://asaas.teste/v3",
    urlDoSite: "https://site.teste",
    taxaPercentual: 10,
    // 23h em Sao Paulo no dia 04, ja dia 05 em UTC.
    relogio: () => new Date("2026-12-05T02:00:00Z"),
    buscar: async (url, opcoes) => {
      enviados.push({
        url: String(url),
        chave: new Headers(opcoes?.headers).get("access_token"),
        corpo: JSON.parse(String(opcoes?.body)) as Record<string, unknown>,
      });
      if (resposta) return resposta();
      const id = randomUUID();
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
