import { randomUUID } from "node:crypto";
import type { GatewayDePagamento } from "../nucleo/gateway-de-pagamento.js";

// Nao cobra ninguem nem recebe cartao: o pagamento e simulado numa tela do sistema (RD-023).
export function criarGatewayFalso(): GatewayDePagamento {
  return {
    async iniciarAssinatura() {
      const referencia = `falso_${randomUUID()}`;
      return { referencia, urlDePagamento: `/pagamento-simulado/${referencia}` };
    },
  };
}
