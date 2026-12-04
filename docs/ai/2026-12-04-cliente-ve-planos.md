# Cliente vê os planos

- **Data:** 04/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#99](https://github.com/lucasokwok/shaverly/issues/99), [PR #100](https://github.com/lucasokwok/shaverly/pull/100)

## Pedido

Mostrar ao cliente os planos da barbearia.

## O que a IA propôs

Esconder a seção quando não houver planos e simular o pagamento do adapter falso em uma tela própria, com Aprovar e Recusar, ativada por variável de ambiente.

## O que a equipe decidiu ou rejeitou

Lucas aceitou as duas propostas e mandou parar de pedir revisão ao outro integrante até novo pedido.

## Erros ou limites da IA

Não houve conferência no navegador.

## Como foi verificado

Os testes novos falharam antes do código. `npm run check` passou com o banco local: 298 testes no backend e 100 no frontend.

## Aula relacionada

Secure Systems Architecture: o backend só entrega os planos da barbearia pedida a uma conta de cliente.
