// Porta do provedor que guarda o cartao e cobra (ADR 0004). O dominio conhece so ela.
export type GatewayDePagamento = {
  iniciarAssinatura(pedido: {
    assinaturaId: string;
    nomeDoPlano: string;
    precoCentavos: number;
  }): Promise<{ referencia: string; urlDePagamento: string }>;
};
