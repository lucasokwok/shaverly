# Aviso antes de confirmar um agendamento avulso

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#122](https://github.com/lucasokwok/shaverly/issues/122), PRs [#124](https://github.com/lucasokwok/shaverly/pull/124) (API) e [#125](https://github.com/lucasokwok/shaverly/pull/125) (telas)

## Pedido

Segunda parte do consumo das cotas: avisar antes de confirmar um serviço avulso e mostrar o saldo.

## O que a IA propôs

Entregar em duas partes, o aviso antes do saldo. Avisar quem tem assinatura ativa ou em atraso, com o motivo, sem clique extra; avisar também quando sai pelo plano; mostrar o saldo só do ciclo atual, ao cliente e à equipe. A previsão usa a mesma função pura que decide a marca ao gravar.

## O que a equipe decidiu ou rejeitou

Lucas aceitou as propostas.

## Erros ou limites da IA

Ao repetir um pedido ao GitHub depois de falha de rede, a IA criou a issue em duplicidade (#123) e a fechou. O aviso já exibido não é refeito se a assinatura mudar na mesma tela. As telas não foram vistas no navegador.

## Como foi verificado

A entrega foi dividida em dois PRs, o da API e o das telas, para cada um ficar no verde. Antes da implementação, falharam 3 testes de regra, 3 de integração e 6 de tela. Os testes de tela existentes passaram a esperar a liberação do botão "Agendar". `npm run check` passou com o banco local: 394 testes no backend e 118 no frontend.

## Aula relacionada

Testes: a previsão mostrada na tela e a decisão gravada são a mesma regra pura.
