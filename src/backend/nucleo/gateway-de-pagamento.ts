import type { EventoDePagamento } from "./assinatura.js";

// Porta do provedor que guarda o cartao e cobra (ADR 0004). O dominio conhece so ela.
export type GatewayDePagamento = {
  iniciarAssinatura(pedido: {
    assinaturaId: string;
    nomeDoPlano: string;
    precoCentavos: number;
    // A conta da barbearia no gateway, que recebe a parte dela (RF-017).
    carteira: string | null;
  }): Promise<{ referencia: string; urlDePagamento: string }>;
  cancelarAssinatura(referencia: string): Promise<void>;
  // So o gateway falso tem: produz o evento que um gateway real enviaria.
  simularPagamento?(resultado: EventoDePagamento["resultado"], em: Date): EventoDePagamento;
};
