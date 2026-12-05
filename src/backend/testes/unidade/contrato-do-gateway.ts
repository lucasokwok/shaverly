import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { GatewayDePagamento } from "../../nucleo/gateway-de-pagamento.js";

// Todo adapter de pagamento passa por estes testes (ADR 0004).
export function testarContratoDoGateway(nome: string, criar: () => GatewayDePagamento) {
  const pedido = () => ({
    assinaturaId: randomUUID(),
    nomeDoPlano: "Familia",
    precoCentavos: 15000,
    carteira: "carteira",
  });

  describe(`contrato do gateway: ${nome}`, () => {
    it("inicia a assinatura com uma referencia propria e o endereco de pagamento", async () => {
      const gateway = criar();

      const [uma, outra] = [
        await gateway.iniciarAssinatura(pedido()),
        await gateway.iniciarAssinatura(pedido()),
      ];

      expect(uma.referencia).toBeTruthy();
      expect(uma.urlDePagamento).toBeTruthy();
      expect(outra.referencia).not.toBe(uma.referencia);
    });

    it("cancela uma assinatura iniciada", async () => {
      const gateway = criar();
      const { referencia } = await gateway.iniciarAssinatura(pedido());

      await expect(gateway.cancelarAssinatura(referencia)).resolves.toBeUndefined();
    });

    it("encerra a cobranca mensal de uma assinatura paga", async () => {
      const gateway = criar();
      const { referencia } = await gateway.iniciarAssinatura(pedido());

      await expect(gateway.encerrarAssinatura(referencia)).resolves.toBeUndefined();
    });
  });
}
