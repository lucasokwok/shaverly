# Gateways de pagamento — pesquisa

> Documento vivo. Atualizado em 28/11/2026.
> Levantamento feito em documentação e buscas. **Nenhum gateway foi testado.**

## Necessidade

- A barbearia cria planos mensais e o cliente assina.
- A cobrança é automática, todo mês, no **cartão de crédito** do cliente.
- O Shaverly retém um percentual e o restante vai para a barbearia (*split*).
- Os dados do cartão não passam pelo sistema do Shaverly.

## Comparação

| Gateway | Assinatura automática com split | Situação | Pendências |
|---|---|---|---|
| **Asaas** | Documentada | Candidato a primeiro adapter real | Testar no sandbox, inclusive se o checkout hospedado aceita split |
| **Stripe** | Documentada (`application_fee_percent`) | Candidato a segundo adapter real | Confirmar se uma plataforma brasileira pode cobrar a comissão |
| **Mercado Pago** | Não encontrada | Fora por ora | Há assinaturas e pagamentos automáticos, mas não encontramos split em nenhum |
| **Pagar.me** | Não pesquisada | **A pesquisar futuramente** | Assinaturas, split, sandbox, checkout hospedado e requisitos de cadastro |

## Referências

- Asaas: [assinaturas](https://docs.asaas.com/docs/assinaturas), [split em assinaturas](https://docs.asaas.com/docs/split-em-assinaturas), [checkout recorrente](https://docs.asaas.com/docs/checkout-com-assinatura-recorrente)
- Stripe: [assinaturas com Connect](https://docs.stripe.com/connect/subscriptions), [taxas da plataforma](https://docs.stripe.com/connect/saas/tasks/app-fees)
- Mercado Pago: [assinaturas](https://www.mercadopago.com.br/developers/pt/docs/subscriptions/overview), [pagamentos automáticos](https://www.mercadopago.com.br/developers/pt/docs/automatic-payments/overview)
