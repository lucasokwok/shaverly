# Planos do dono na API

- **Data:** 04/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#95](https://github.com/lucasokwok/shaverly/issues/95), [PR #96](https://github.com/lucasokwok/shaverly/pull/96)

## Pedido

Começar a primeira fatia dos planos (RD-023).

## O que a IA propôs

Exigir nome, preço e ao menos um serviço, com descrição opcional; permitir reativar um plano desativado; dividir a fatia, entregando antes a API e depois a tela e a desativação.

## O que a equipe decidiu ou rejeitou

Lucas aceitou o mínimo para criar e a reativação. Trocou a lista em ordem alfabética, escolhida pela IA, pela ordem de preço, do menor para o maior.

## Erros ou limites da IA

A primeira versão da listagem tinha uma variável sem uso, recusada pelo lint.

## Como foi verificado

Testes de unidade e de integração falharam antes do código. A migração foi aplicada só no banco local. `npm run check` passou: 296 testes no backend e 92 no frontend. Não há tela nesta entrega.

## Aula relacionada

Secure Systems Architecture: a permissão e o recorte por barbearia são verificados no backend e no banco.
