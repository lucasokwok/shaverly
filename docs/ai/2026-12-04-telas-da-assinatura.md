# Telas da assinatura

- **Data:** 04/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#105](https://github.com/lucasokwok/shaverly/issues/105), [PR #106](https://github.com/lucasokwok/shaverly/pull/106)

## Pedido

Construir as telas para assinar um plano.

## O que a IA propôs

Mostrar o pagamento simulado dentro da área da barbearia, sem página própria com endereço, porque o sistema não tem rotas de página.

## O que a equipe decidiu ou rejeitou

Lucas aceitou a proposta e voltou a pedir a revisão do outro integrante nos PRs.

## Erros ou limites da IA

A tela não permite simular a falha de uma cobrança de assinatura ativa; o atraso só é demonstrável pela API. Não houve conferência no navegador.

## Como foi verificado

Os testes de tela falharam antes do código. `npm run check` passou com o banco local: 322 testes no backend e 104 no frontend.

## Aula relacionada

Secure Systems Architecture: dados de cartão não passam pelo sistema.
