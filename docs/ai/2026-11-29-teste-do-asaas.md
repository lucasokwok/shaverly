# Novo teste do Asaas depois da aprovação da conta

- **Data:** 29/11/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#26](https://github.com/lucasokwok/shaverly/issues/26) · [PR #34](https://github.com/lucasokwok/shaverly/pull/34)

## Pedido

Rodar os testes do Asaas, informando que a conta acabara de ser aprovada.

## O que a IA propôs

Limitar o teste à criação da subconta pelo Shaverly e à primeira cobrança com split.

## O que a equipe decidiu ou rejeitou

- Pediu a execução dos testes no sandbox e pagou os dois checkouts na página do Asaas, informando ter usado apenas dados de teste.
- Autorizou a aprovação simulada da conta.
- Habilitou o split no painel do Asaas.
- Confirmou a recomendação de usar o Asaas como primeiro adapter real e a Stripe como segundo, se sobrar tempo.

## Erros ou limites da IA

- Informou que a conta estava aprovada com base apenas na consulta de situação; a consulta de dados comerciais ainda mostrava `PENDING`.
- Montou o checkout com o campo `percentualValue`, do guia de split; a API recusou e a referência indicou `percentageValue`.
- A subconta só foi criada depois que os dados comerciais passaram a `APPROVED`. A pendência é a causa provável das recusas, mas a mensagem da API não a aponta.
- A rede local falhou ao conectar em várias chamadas, que foram repetidas.
- Crédito do split, renovação, falha, cancelamento, reembolso, *webhooks* e produção não foram testados.

## Como foi verificado

Chamadas à API do sandbox com scripts descartáveis, fora do repositório. Depois de cada pagamento, consulta da assinatura e da cobrança; no segundo, também dos splits pagos pela conta principal e recebidos pela subconta e dos saldos. Resultados em [gateways de pagamento](../architecture/gateways-de-pagamento.md).

## Aula relacionada

*Designing for Evolution*: testar as dependências externas antes de comprometer o desenho com elas ([ADR 0004](../adr/0004-gateway-de-pagamento.md)).
