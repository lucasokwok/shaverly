# Barbearia favorita

- **Data:** 04/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#89](https://github.com/lucasokwok/shaverly/issues/89), [PR #90](https://github.com/lucasokwok/shaverly/pull/90)

## Pedido

Concluir a prioridade 3.

## O que a IA propôs

Uma coluna na conta de cliente, `PUT /api/favorita` e, na tela, um botão para marcar ou remover; a favorita abre ao entrar. Textos e disposição foram escolhidos pela IA. A retrospectiva da prioridade foi escrita pela IA e não foi revisada pela equipe antes do merge.

## O que a equipe decidiu ou rejeitou

- Lucas autorizou o merge dos PRs da prioridade 3 com o CI verde.

## Erros ou limites da IA

- A tela não foi testada em navegador contra a API real.

## Como foi verificado

Testes da rota e da tela falharam antes da implementação. Depois, `npm run check` no banco local. A migração `0014` **não foi aplicada no Neon**.

## Aula relacionada

*Beyond the Code Factory*: incremento pequeno e observável.
