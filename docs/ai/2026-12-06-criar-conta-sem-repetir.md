# Criar conta sem repetir os dados

- **Data:** 06/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#213](https://github.com/lucasokwok/shaverly/issues/213) / [#214](https://github.com/lucasokwok/shaverly/pull/214)

## Pedido

João testou o protótipo e não gostou do cadastro: depois de informar os 4 dados, a tela seguinte pedia dois deles de novo.

## O que a IA propôs

Criar a conta leva direto à escolha da barbearia, com as conferências e mensagens do app. A conta criada também passa a abrir pelo login.

## O que a equipe decidiu ou rejeitou

João decidiu que os dados são pedidos só uma vez, quando se preenchem os 4. "Complete seu cadastro" fica só para o caso raro da RF-072, em que a conta foi criada no login mas o nome e o telefone não foram gravados.

## Erros ou limites da IA

- O protótipo, feito pela IA, ligava as duas telas em sequência. O app nunca fez isso.
- A conta nova abre com os dados fictícios da Carla, inclusive o nome no cabeçalho.

## Como foi verificado

Teste de cliques num Chrome controlado por script; no app, o cadastro com os 4 dados entrou direto.

## Aula relacionada

Aula 2: o teste de quem usa achou o que os testes de cliques não procuravam.
