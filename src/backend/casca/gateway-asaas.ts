import { z } from "zod";
import type { GatewayDePagamento } from "../nucleo/gateway-de-pagamento.js";

// Somente o ambiente de teste: nada aqui cobra de verdade.
export const SANDBOX_DO_ASAAS = "https://api-sandbox.asaas.com/v3";

// O checkout exige uma imagem por item; esta tem um unico ponto.
const IMAGEM =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const checkout = z.object({ id: z.string().min(1), link: z.url() });
const recusa = z.object({ errors: z.array(z.object({ code: z.string() })) });

type Configuracao = {
  chave: string;
  urlDaApi?: string;
  // Para onde o Asaas devolve o cliente. Precisa ser publico: localhost e recusado.
  urlDoSite: string;
  // A parte do Shaverly (RF-081); o restante do valor liquido vai para a barbearia.
  taxaPercentual: number;
  relogio: () => Date;
  buscar?: typeof fetch;
};

// Assinatura nativa pelo checkout hospedado: o cartao so existe na pagina do Asaas (ADR 0004).
export function criarGatewayAsaas({
  chave,
  urlDaApi = SANDBOX_DO_ASAAS,
  urlDoSite,
  taxaPercentual,
  relogio,
  buscar = fetch,
}: Configuracao): GatewayDePagamento {
  async function enviar(caminho: string, corpo: object) {
    const resposta = await buscar(`${urlDaApi}${caminho}`, {
      method: "POST",
      headers: {
        access_token: chave,
        "content-type": "application/json",
        "user-agent": "adapter-de-assinaturas",
      },
      body: JSON.stringify(corpo),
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
        await enviar("/checkouts", {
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

    // Vale para a pendente. O Asaas recusa se o checkout ja nao estiver ativo.
    async cancelarAssinatura(referencia) {
      await enviar(`/checkouts/${encodeURIComponent(referencia)}/cancel`, {});
    },
  };
}
