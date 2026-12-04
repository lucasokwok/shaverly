import { randomUUID } from "node:crypto";
import type { GatewayDePagamento } from "../nucleo/gateway-de-pagamento.js";

// Mesmo dia do mes seguinte, ou o ultimo dia dele quando nao existe.
export function proximaCobranca(pagoEm: Date) {
  const proxima = new Date(pagoEm);
  proxima.setUTCMonth(proxima.getUTCMonth() + 1);
  // O dia mudou porque o mes seguinte e mais curto.
  if (proxima.getUTCDate() !== pagoEm.getUTCDate()) proxima.setUTCDate(0);
  return proxima;
}

// Nao cobra ninguem nem recebe cartao: o pagamento e simulado numa tela do sistema (RD-023).
export function criarGatewayFalso(): GatewayDePagamento {
  return {
    async iniciarAssinatura() {
      const referencia = `falso_${randomUUID()}`;
      return { referencia, urlDePagamento: `/pagamento-simulado/${referencia}` };
    },
    // Nada a cancelar: nao ha cobranca.
    async cancelarAssinatura() {},
    simularPagamento: (resultado, em) => ({ resultado, em, proximaCobranca: proximaCobranca(em) }),
  };
}
