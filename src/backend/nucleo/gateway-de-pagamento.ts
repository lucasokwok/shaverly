import type { EventoDePagamento } from "./assinatura.js";

// O que um aviso do gateway significa para a assinatura com aquela referencia.
export type AvisoDoGateway =
  | { tipo: "nao-autorizado" }
  | { tipo: "ignorado" }
  | { tipo: "encerrada"; referencia: string }
  | { tipo: "pagamento"; referencia: string; evento: EventoDePagamento };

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
  // Para a cobranca mensal de uma assinatura que ja foi paga (RF-087).
  encerrarAssinatura(referencia: string): Promise<void>;
  // So um gateway que envia avisos tem. Confere a origem antes de ler.
  interpretarEvento?(
    cabecalhos: Record<string, string | string[] | undefined>,
    corpo: unknown,
  ): AvisoDoGateway;
  // So o gateway falso tem: produz o evento que um gateway real enviaria.
  simularPagamento?(resultado: EventoDePagamento["resultado"], em: Date): EventoDePagamento;
};
