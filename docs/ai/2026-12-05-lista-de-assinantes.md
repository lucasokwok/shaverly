# Lista de assinantes

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#147](https://github.com/lucasokwok/shaverly/issues/147), PRs [#148](https://github.com/lucasokwok/shaverly/pull/148) (API) e [#150](https://github.com/lucasokwok/shaverly/pull/150) (tela)

## Pedido

Última entrega das assinaturas: o dono ver quem assina (RF-088).

## O que a IA propôs

Listar ativas, em atraso e canceladas com saldo, com telefone, preço pago e data do ciclo, só para consulta, em ordem alfabética.

## O que a equipe decidiu ou rejeitou

Lucas rejeitou a ordem única e pediu ordenações à escolha do dono, citando ver quem está mais perto de vencer. Aceitou as quatro opções propostas depois e que os já vencidos apareçam no topo.

## Erros ou limites da IA

A ordenação é feita na tela, sobre a lista inteira, sem paginação. A tela não foi vista no navegador.

## Como foi verificado

Antes da implementação, falharam 7 testes do backend, e o arquivo de testes da tela, porque o componente não existia. Depois de reaplicar o trabalho sobre a `main` com a desativação de planos, `npm run check` passou com o banco local: 427 testes no backend e 136 no frontend. A entrega foi dividida em dois PRs, o da API e o da tela.

## Aula relacionada

Requisitos: a RF-088 listava três dados e quem vê; a necessidade de ordenar só apareceu ao descrever a tela.
