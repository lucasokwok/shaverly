# Busca no balcão: tela

- **Data:** 04/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#85](https://github.com/lucasokwok/shaverly/issues/85), [PR #86](https://github.com/lucasokwok/shaverly/pull/86)

## Pedido

Finalizar a prioridade 3: os três campos de busca na tela de agendamento.

## O que a IA propôs

Os três campos no primeiro passo, aproveitando o telefone que já existia; a lista aparece enquanto se digita, e o clique segue o agendamento. O botão Continuar mantém o caminho de telefone novo ou sem telefone. Textos e disposição foram escolhidos pela IA.

## O que a equipe decidiu ou rejeitou

- Lucas autorizou o merge dos PRs da prioridade 3 com o CI verde.

## Erros ou limites da IA

- Cada letra digitada faz um pedido; não há espera entre teclas.
- A tela não ganhou desenho visual.

## Como foi verificado

Testes da tela falharam antes da implementação. Depois, `npm run check` no banco local. Não testado em navegador contra a API real.

## Aula relacionada

*Architectural Feedback*: testes de comportamento na tela.
