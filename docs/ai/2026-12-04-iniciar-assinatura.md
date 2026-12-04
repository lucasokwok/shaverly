# Início da assinatura com o gateway falso

- **Data:** 04/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#101](https://github.com/lucasokwok/shaverly/issues/101), [PR #102](https://github.com/lucasokwok/shaverly/pull/102)

## Pedido

Começar a assinatura com o adapter falso.

## O que a IA propôs

Manter pendente a assinatura com o primeiro pagamento recusado e guardar nela o preço da contratação. Dividir em três entregas: início, evento do gateway e telas.

## O que a equipe decidiu ou rejeitou

Lucas aceitou as duas regras.

## Erros ou limites da IA

A porta ainda não tem o split, o cancelamento nem a leitura de eventos. A escolha do gateway pela variável de ambiente não tem teste próprio.

## Como foi verificado

Os testes novos falharam antes do código. A migração foi aplicada só no banco local. `npm run check` passou: 309 testes no backend e 100 no frontend.

## Aula relacionada

Aula 6 — The Architecture of Change: o provedor de pagamento fica atrás de uma porta.
