# Gateways de pagamento — pesquisa

> Documento vivo. Atualizado em 28/11/2026.
> Levantamento em documentação e buscas, com testes parciais nos sandboxes ([issue #26](https://github.com/lucasokwok/shaverly/issues/26)). **Nenhuma cobrança com split foi paga ainda.**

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

## Testes nos sandboxes (28/11/2026)

| Gateway | Teste | Resultado |
|---|---|---|
| Asaas | Criar subconta com a conta principal de pessoa física | Recusado (403): só pessoa jurídica |
| Asaas | O mesmo, logo após mudar a conta para pessoa jurídica | Recusado com a mesma mensagem; dados comerciais em análise (`PENDING`), prazo informado de até 2 dias úteis |
| Asaas | Assinatura com split | **Não testado.** Aguarda a aprovação da conta |
| Stripe | Criar conta conectada brasileira pela API v1 | Recusado: a Stripe indica a API v2 |
| Stripe | Criar conta conectada brasileira pela API v2, com a plataforma ou a Stripe responsável | Aceito nas duas configurações |
| Stripe | Abrir checkout de assinatura com comissão de 10% (valor arbitrário) | Aceito antes do cadastro da conta ser concluído: cobrança direta nas duas configurações; com destino, apenas na configuração com a Stripe responsável (a outra foi recusada por falta da permissão de transferência) |
| Stripe | Pagar a assinatura e conferir a comissão | **Não testado.** Falta concluir o cadastro da conta conectada |

**Requisito informado por Lucas:** a barbearia não deve precisar abrir por conta própria uma conta no Asaas. O caminho a testar é a criação de subconta pelo Shaverly. A equipe decidiu não criar uma segunda conta manual e aguardar a aprovação.

## Referências

- Asaas: [assinaturas](https://docs.asaas.com/docs/assinaturas), [split em assinaturas](https://docs.asaas.com/docs/split-em-assinaturas), [checkout recorrente](https://docs.asaas.com/docs/checkout-com-assinatura-recorrente)
- Stripe: [assinaturas com Connect](https://docs.stripe.com/connect/subscriptions), [taxas da plataforma](https://docs.stripe.com/connect/saas/tasks/app-fees)
- Mercado Pago: [assinaturas](https://www.mercadopago.com.br/developers/pt/docs/subscriptions/overview), [pagamentos automáticos](https://www.mercadopago.com.br/developers/pt/docs/automatic-payments/overview)
