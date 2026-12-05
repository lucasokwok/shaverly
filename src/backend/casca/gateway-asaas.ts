import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { AvisoDoGateway, GatewayDePagamento } from "../nucleo/gateway-de-pagamento.js";
import { proximaCobranca } from "../nucleo/proxima-cobranca.js";

// Somente o ambiente de teste: nada aqui cobra de verdade.
export const SANDBOX_DO_ASAAS = "https://api-sandbox.asaas.com/v3";

// O checkout exige uma imagem por item; esta tem um unico ponto.
const IMAGEM =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const checkout = z.object({ id: z.string().min(1), link: z.url() });
const recusa = z.object({ errors: z.array(z.object({ code: z.string() })) });
const assinaturas = z.object({
  hasMore: z.boolean(),
  data: z.array(z.object({ id: z.string().min(1), checkoutSession: z.string().nullish() })),
});

// So os campos usados; o Asaas pode acrescentar outros.
const avisoDeCobranca = z.object({
  event: z.string(),
  payment: z.object({ checkoutSession: z.string().min(1), dueDate: z.iso.date() }),
});
const avisoDeCheckout = z.object({
  event: z.enum(["CHECKOUT_EXPIRED", "CHECKOUT_CANCELED"]),
  checkout: z.object({ id: z.string().min(1) }),
});

const RESULTADOS: Record<string, "confirmado" | "recusado"> = {
  PAYMENT_CONFIRMED: "confirmado",
  PAYMENT_RECEIVED: "confirmado",
  PAYMENT_OVERDUE: "recusado",
  PAYMENT_CREDIT_CARD_CAPTURE_REFUSED: "recusado",
  PAYMENT_REPROVED_BY_RISK_ANALYSIS: "recusado",
};

function lerAviso(corpo: unknown): AvisoDoGateway {
  const checkout = avisoDeCheckout.safeParse(corpo);
  if (checkout.success) return { tipo: "encerrada", referencia: checkout.data.checkout.id };
  const cobranca = avisoDeCobranca.safeParse(corpo);
  const resultado = cobranca.success ? RESULTADOS[cobranca.data.event] : undefined;
  if (!cobranca.success || !resultado) return { tipo: "ignorado" };
  const { checkoutSession, dueDate } = cobranca.data.payment;
  // O ciclo vai do vencimento ao mes seguinte; meio-dia evita a troca de dia pelo fuso.
  const em = new Date(`${dueDate}T12:00:00Z`);
  const evento = { resultado, em, proximaCobranca: proximaCobranca(em) };
  return { tipo: "pagamento", referencia: checkoutSession, evento };
}

// Compara resumos de mesmo tamanho, sem revelar a senha pelo tempo da resposta.
const resumo = (texto: string) => createHash("sha256").update(texto).digest();

type Configuracao = {
  chave: string;
  urlDaApi?: string;
  // Para onde o Asaas devolve o cliente. Precisa ser publico: localhost e recusado.
  urlDoSite: string;
  // A parte do Shaverly (RF-081); o restante do valor liquido vai para a barbearia.
  taxaPercentual: number;
  // O Asaas a envia em cada aviso.
  senhaDoWebhook: string;
  relogio: () => Date;
  buscar?: typeof fetch;
};

// Assinatura nativa pelo checkout hospedado: o cartao so existe na pagina do Asaas (ADR 0004).
export function criarGatewayAsaas({
  chave,
  urlDaApi = SANDBOX_DO_ASAAS,
  urlDoSite,
  taxaPercentual,
  senhaDoWebhook,
  relogio,
  buscar = fetch,
}: Configuracao): GatewayDePagamento {
  async function pedir(method: "GET" | "POST" | "DELETE", caminho: string, corpo?: object) {
    const resposta = await buscar(`${urlDaApi}${caminho}`, {
      method,
      headers: {
        access_token: chave,
        "content-type": "application/json",
        "user-agent": "adapter-de-assinaturas",
      },
      body: corpo && JSON.stringify(corpo),
      signal: AbortSignal.timeout(10_000),
    });
    if (resposta.ok) return (await resposta.json()) as unknown;
    // So os codigos vao para a mensagem, que acaba no log.
    const motivo = recusa.safeParse(await resposta.json().catch(() => null));
    const codigos = motivo.success ? motivo.data.errors.map((e) => e.code).join(", ") : "";
    throw new Error(`Asaas respondeu ${resposta.status}: ${codigos}`);
  }

  return {
    async iniciarAssinatura({ assinaturaId, nomeDoPlano, precoCentavos, carteira }) {
      if (!carteira) throw new Error("Barbearia sem carteira no Asaas");
      const hoje = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" });
      const criado = checkout.parse(
        await pedir("POST", "/checkouts", {
          billingTypes: ["CREDIT_CARD"],
          chargeTypes: ["RECURRENT"],
          // O maximo aceito: um dia.
          minutesToExpire: 1440,
          externalReference: assinaturaId,
          callback: { successUrl: urlDoSite, cancelUrl: urlDoSite, expiredUrl: urlDoSite },
          items: [
            {
              name: nomeDoPlano.slice(0, 30).trim(),
              quantity: 1,
              value: precoCentavos / 100,
              imageBase64: IMAGEM,
            },
          ],
          subscription: { cycle: "MONTHLY", nextDueDate: hoje.format(relogio()) },
          splits: [{ walletId: carteira, percentageValue: 100 - taxaPercentual }],
        }),
      );
      return { referencia: criado.id, urlDePagamento: criado.link };
    },

    interpretarEvento(cabecalhos, corpo) {
      const recebida = cabecalhos["asaas-access-token"];
      if (typeof recebida !== "string" || !timingSafeEqual(resumo(recebida), resumo(senhaDoWebhook))) {
        return { tipo: "nao-autorizado" };
      }
      return lerAviso(corpo);
    },

    // A referencia guardada e a do checkout. O Asaas ignora o filtro por ela na listagem,
    // por isso a assinatura e procurada aqui. Sem acha-la, falha: a cobranca continuaria.
    async encerrarAssinatura(referencia) {
      for (let inicio = 0; ; inicio += 100) {
        const caminho = `/subscriptions?limit=100&offset=${inicio}`;
        const pagina = assinaturas.parse(await pedir("GET", caminho));
        const alvo = pagina.data.find((a) => a.checkoutSession === referencia);
        if (alvo) {
          await pedir("DELETE", `/subscriptions/${encodeURIComponent(alvo.id)}`);
          return;
        }
        if (!pagina.hasMore) throw new Error("Assinatura nao encontrada no Asaas");
      }
    },

    // Vale para a pendente. O Asaas recusa se o checkout ja nao estiver ativo.
    async cancelarAssinatura(referencia) {
      await pedir("POST", `/checkouts/${encodeURIComponent(referencia)}/cancel`, {});
    },
  };
}
