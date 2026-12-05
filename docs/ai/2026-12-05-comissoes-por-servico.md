# Comissão por serviço e barbeiros de cada serviço

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#151](https://github.com/lucasokwok/shaverly/issues/151), PRs [#152](https://github.com/lucasokwok/shaverly/pull/152) (API) e [#153](https://github.com/lucasokwok/shaverly/pull/153) (telas)

## Pedido

Seguir para o dashboard com comissão.

## O que a IA propôs

Uma porcentagem por profissional, sobre o preço do serviço também no "pelo plano", um mês do calendário e uma tabela sem gráficos.

## O que a equipe decidiu ou rejeitou

Lucas rejeitou a comissão por profissional: ela é do serviço, com uma porcentagem para o avulso e outra para o "pelo plano", e ganha quem realiza. Pediu períodos de 7, 15 e 30 dias e entre duas datas, e que as comissões fiquem na tela de serviços, onde o dono também vincula os barbeiros. Pediu gráficos numa entrega futura. Também questionou a estimativa de que o dashboard seria grande.

## Erros ou limites da IA

A IA havia exagerado o tamanho do dashboard: o difícil eram as regras indefinidas, não o cálculo. As telas não foram vistas no navegador.

## Como foi verificado

Antes da implementação, falharam 7 testes de integração, o arquivo de testes da regra e o da tela, que não carregavam, e 1 teste de tela do balcão. `npm run check` passou com o banco local, com 441 testes no backend e 140 no frontend. A entrega foi dividida em dois PRs, o da API e o das telas.

## Aula relacionada

Requisitos: descrever a tela mudou o modelo da comissão antes de haver código.
