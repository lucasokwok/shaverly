# Protótipo conforme o backend

- **Data:** 06/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#212](https://github.com/lucasokwok/shaverly/issues/212)

## Pedido

Deixar o front coerente com o back, depois da varredura do mesmo dia.

## O que a IA propôs

A tela do Financeiro em `dono.html`, com os textos da [tela do app](https://github.com/lucasokwok/shaverly/pull/211), e o cabeçalho da equipe sem os nomes, que a API não envia.

## O que a equipe decidiu ou rejeitou

João pediu a coerência. A IA recomendou tirar os nomes em vez de mudar o backend no dia do congelamento, e João mandou seguir (decisão 35 de [`docs/design/sistema.md`](../design/sistema.md)).

## Erros ou limites da IA

As telas anteriores mostravam nomes sem conferir se a API os enviava. O Financeiro do protótipo não tem cliques: o período não muda os números.

## Como foi verificado

Testes de cliques e auditoria por script em 390 e 1440 px, sem falhas. Nenhum arquivo de `src/` mudou.

## Aula relacionada

Aula 8: o protótipo promete só o que o sistema entrega.
