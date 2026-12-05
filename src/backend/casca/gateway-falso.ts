import { randomUUID } from "node:crypto";
import type { GatewayDePagamento } from "../nucleo/gateway-de-pagamento.js";
import { proximaCobranca } from "../nucleo/proxima-cobranca.js";

// Nao cobra ninguem nem recebe cartao: o pagamento e simulado numa tela do sistema (RD-023).
export function criarGatewayFalso(): GatewayDePagamento {
  return {
    async iniciarAssinatura() {
      const referencia = `falso_${randomUUID()}`;
      return { referencia, urlDePagamento: `/pagamento-simulado/${referencia}` };
    },
    // Nada a cancelar: nao ha cobranca.
    async cancelarAssinatura() {},
    async encerrarAssinatura() {},
    // A recusa simulada e a da cobranca seguinte, ainda nao paga.
    simularPagamento: (resultado, em) => {
      const inicio = resultado === "recusado" ? proximaCobranca(em) : em;
      return { resultado, em: inicio, proximaCobranca: proximaCobranca(inicio) };
    },
  };
}
