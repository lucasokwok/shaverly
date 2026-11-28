# Teste de assinatura com split no Asaas e na Stripe

- **Data:** 28/11/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#26](https://github.com/lucasokwok/shaverly/issues/26) · [PR #27](https://github.com/lucasokwok/shaverly/pull/27)

## Pedido

Testar nos sandboxes a assinatura mensal com divisão do valor, antes de escrever os adapters.

## O que a IA propôs

Variáveis de ambiente apenas com chaves de teste, scripts descartáveis com dados fictícios e pagamento sempre na página do gateway, para que dados de cartão não passassem pelo código. Depois do bloqueio no Asaas, terminar primeiro o teste da Stripe.

## O que a equipe decidiu ou rejeitou

- Mudou a conta de teste do Asaas para pessoa jurídica após a recusa da subconta.
- **Rejeitou** que cada barbearia precise abrir por conta própria uma conta no Asaas.
- **Rejeitou** criar uma segunda conta de sandbox e adiou o Asaas até a aprovação.
- Concluiu o cadastro da conta conectada na Stripe, pagou os dois checkouts e autorizou excluir a conta.

## Erros ou limites da IA

- Apresentou como saída a barbearia criar a própria conta no Asaas, o que contrariava a expectativa da equipe.
- Tentou criar contas conectadas pela API v1 da Stripe, que recusou e indicou a v2.
- A hipótese de que a análise pendente bloqueia a subconta **não foi confirmada**.
- O cadastro na Stripe precisou de três tentativas. Dados que pareciam reais foram informados no sandbox e depois substituídos em parte, e a conta foi excluída. Os valores de teste precisam ser destacados antes de qualquer formulário.
- A rede local falhou várias vezes ao conectar, e os scripts passaram a repetir a tentativa.
- Renovação, falha de pagamento, cancelamento, reembolso, *webhooks* e produção não foram testados.

## Como foi verificado

Consultas à API de teste da Stripe depois do pagamento: situação das assinaturas, fatura, cobrança, taxas, transferência e comissão recebida. Os resultados estão em [gateways de pagamento](../architecture/gateways-de-pagamento.md).

## Aula relacionada

*Designing for Evolution*: testar as dependências externas antes de comprometer o desenho com elas ([ADR 0004](../adr/0004-gateway-de-pagamento.md)).
