# Gateways de pagamento — pesquisa

> Documento vivo. Atualizado em 05/12/2026.
> Levantamento em documentação e buscas, com testes parciais nos sandboxes ([issue #26](https://github.com/lucasokwok/shaverly/issues/26)). No Asaas e na Stripe, a primeira cobrança com divisão do valor foi paga no ambiente de teste.

## Necessidade

- A barbearia cria planos mensais e o cliente assina.
- A cobrança é automática, todo mês, no **cartão de crédito** do cliente.
- O Shaverly retém um percentual e o restante vai para a barbearia (*split*).
- Os dados do cartão não passam pelo sistema do Shaverly.

## Comparação

| Gateway | Assinatura automática com split | Situação | Pendências |
|---|---|---|---|
| **Asaas** | Documentada | Primeiro adapter real | Split, *webhook* de pagamento confirmado e cancelamento de assinatura ativa validados; falta liquidação, renovação e falha |
| **Stripe** | Documentada (`application_fee_percent`) | Segundo adapter real, se houver tempo | Comissão confirmada no teste; falta renovação, falha, cancelamento e *webhook* |
| **Mercado Pago** | Não encontrada | Fora por ora | Há assinaturas e pagamentos automáticos, mas não encontramos split em nenhum |
| **Pagar.me** | Não pesquisada | **A pesquisar futuramente** | Assinaturas, split, sandbox, checkout hospedado e requisitos de cadastro |

## Testes nos sandboxes (28/11 a 04/12/2026)

| Gateway | Teste | Resultado |
|---|---|---|
| Asaas | Criar subconta com a conta principal de pessoa física | Recusado (403): só pessoa jurídica |
| Asaas | O mesmo, logo após mudar a conta para pessoa jurídica | Recusado com a mesma mensagem; dados comerciais em análise (`PENDING`), prazo informado de até 2 dias úteis |
| Asaas | 29/11: consultar a situação da conta | Situação geral, documentação, dados bancários e comerciais `APPROVED`; a consulta de dados comerciais mostra pessoa jurídica, mas ainda `PENDING` |
| Asaas | 29/11: criar subconta (MEI fictício) depois da aprovação | Recusado (403) com a mensagem de que contas de pessoa física não podem criar subcontas |
| Asaas | 29/11: criar checkout de assinatura mensal de R$ 80,00, sem split | Aceito, com link para a página do Asaas |
| Asaas | 29/11: pagar o checkout com cartão de crédito na página do Asaas | **Aprovado:** assinatura ativa, primeira cobrança confirmada (valor líquido de R$ 77,92) e próximo vencimento em 29/12 |
| Asaas | 29/11: aprovar a conta pelo endpoint exclusivo do sandbox | Dados comerciais passaram de `PENDING` para `APPROVED` |
| Asaas | 29/11: criar a mesma subconta fictícia (MEI) depois disso | **Aprovado:** subconta criada pela API, com carteira própria |
| Asaas | 29/11: criar checkout de assinatura com split antes de habilitar o recurso | Recusado (400): criação de split desabilitada na conta; é preciso habilitar no painel, em Integrações > Segurança, com código de confirmação |
| Asaas | 29/11: o mesmo, com split habilitado e o campo `percentualValue` | Recusado (400): no checkout o campo é `percentageValue`, diferente do usado no guia e retornado pela assinatura |
| Asaas | 29/11: criar e pagar o checkout de R$ 80,00 com 90% para a subconta (percentual arbitrário) | **Aprovado:** assinatura e primeira cobrança confirmada, com split de R$ 70,12 registrado nas duas contas, aguardando crédito |
| Asaas | 04/12: criar checkout de assinatura com split pelo campo `splits` e `percentageValue`, e cancelá-lo, inclusive pelo adapter do sistema | Aceito; cancelar de novo é recusado (400, `invalid_action`) |
| Asaas | 04/12: criar checkout com retorno para `localhost` | Recusado (400): `successUrl` e `cancelUrl` inválidos |
| Asaas | 04/12: consultar pela API a assinatura paga em 29/11 | As cobranças e a assinatura trazem `checkoutSession`; o `nextDueDate` da assinatura já está uma cobrança à frente |
| Asaas | 04/12: assinar pelo site publicado, pagar o checkout de R$ 80,00 com cartão de teste e receber o *webhook* | **Aprovado:** assinatura ativa no sistema, com ciclo até 04/01/2027; cobrança confirmada (líquido de R$ 77,92) e split de R$ 70,12 (90%) aguardando crédito |
| Asaas | 05/12: listar assinaturas filtrando por `checkoutSession` | O filtro é ignorado: a listagem traz todas, inclusive com um checkout inexistente. Cada assinatura informa o seu `checkoutSession`, e o adapter procura por ele |
| Asaas | 05/12: assinar pelo site publicado, pagar com cartão de teste e cancelar a assinatura ativa pela tela | **Aprovado:** assinatura excluída no Asaas, sem cobrança futura; a cobrança já paga continua confirmada, com split de R$ 70,12 aguardando crédito. A outra assinatura continuou ativa |
| Stripe | Criar conta conectada brasileira pela API v1 | Recusado: a Stripe indica a API v2 |
| Stripe | Criar conta conectada brasileira pela API v2, com a plataforma ou a Stripe responsável | Aceito nas duas configurações |
| Stripe | Abrir checkout de assinatura com comissão de 10% (valor arbitrário) | Aceito antes do cadastro da conta ser concluído: cobrança direta nas duas configurações; com destino, apenas na configuração com a Stripe responsável (a outra foi recusada por falta da permissão de transferência) |
| Stripe | Concluir o cadastro da conta conectada, na página da Stripe, com a Stripe responsável | Conta liberada para cobrar e receber depois de usar os valores de teste de endereço e nome |
| Stripe | Pagar assinatura mensal de R$ 80,00 com comissão de 10%, nos dois modelos | **Aprovado:** assinaturas ativas e R$ 8,00 de comissão em cada uma |

### Divisão observada no Asaas (primeira cobrança de R$ 80,00)

| Modelo | Taxa do Asaas | Parte da barbearia (90% do líquido) | Parte do Shaverly |
|---|---|---|---|
| Cobrança na conta do Shaverly | R$ 2,08 | R$ 70,12 | R$ 7,80 (restante calculado) |

O percentual incide sobre o valor líquido, então a taxa é repartida na mesma proporção. O split ficou em `AWAITING_CREDIT` e os saldos das duas contas em zero: **o crédito não foi observado**. A cobrança na conta da barbearia com repasse ao Shaverly não foi testada. Até 29/11, não tinham sido testados renovação, falha de pagamento, cancelamento, reembolso, *webhooks*, o cadastro e a aprovação da subconta nem o ambiente de produção.

A [documentação de subcontas](https://docs.asaas.com/docs/criacao-de-subcontas) informa limites em produção durante um período de avaliação regulatória, e a aprovação simulada vale apenas no sandbox.

### Divisão observada na Stripe (primeira cobrança de R$ 80,00)

| Modelo | Taxa da Stripe | Quem pagou a taxa | Líquido da barbearia | Líquido do Shaverly |
|---|---|---|---|---|
| Cobrança direta (na conta da barbearia) | R$ 3,58 | Barbearia | R$ 68,42 | R$ 8,00 |
| Com destino (na conta do Shaverly) | R$ 3,58 | Shaverly | R$ 72,00 | R$ 4,42 |

O resultado indica que o adapter Stripe é viável. A escolha entre os dois modelos **não foi feita**. Também não foram testados renovação, falha de pagamento, cancelamento, reembolso, *webhooks* nem o ambiente de produção.

Depois do teste, a conta conectada paga foi excluída. Os scripts usados foram descartáveis e não fazem parte do repositório.

**Requisito informado por Lucas:** a barbearia não deve precisar abrir por conta própria uma conta no Asaas. O caminho a testar é a criação de subconta pelo Shaverly. A equipe decidiu não criar uma segunda conta manual; a criação pelo Shaverly funcionou no sandbox em 29/11.

## Decisão sobre os adapters (29/11/2026)

O **Asaas** será o primeiro adapter real, porque o fluxo completo, com subconta criada pelo Shaverly e split, foi testado. A **Stripe** será o segundo, somente se sobrar tempo ([prioridades](../prioridades.md)). Antes vêm o login e a publicação.

## Referências

- Asaas: [assinaturas](https://docs.asaas.com/docs/assinaturas), [split em assinaturas](https://docs.asaas.com/docs/split-em-assinaturas), [checkout recorrente](https://docs.asaas.com/docs/checkout-com-assinatura-recorrente)
- Stripe: [assinaturas com Connect](https://docs.stripe.com/connect/subscriptions), [taxas da plataforma](https://docs.stripe.com/connect/saas/tasks/app-fees)
- Mercado Pago: [assinaturas](https://www.mercadopago.com.br/developers/pt/docs/subscriptions/overview), [pagamentos automáticos](https://www.mercadopago.com.br/developers/pt/docs/automatic-payments/overview)
