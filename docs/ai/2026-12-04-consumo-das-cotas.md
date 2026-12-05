# Consumo das cotas ao agendar

- **Data:** 04/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#113](https://github.com/lucasokwok/shaverly/issues/113), [PR #114](https://github.com/lucasokwok/shaverly/pull/114)

## Pedido

Construir a primeira parte do consumo das cotas: a regra e a marca "pelo plano" no agendamento.

## O que a IA propôs

Perguntar em duas rodadas o que a RD-023 não definia. Recomendou deixar avulso o atendimento do ciclo ainda não pago e restaurar o cancelamento desfeito sem bloquear. Dividir a parte 1 em três entregas.

## O que a equipe decidiu ou rejeitou

Lucas rejeitou deixar avulso: o ciclo seguinte conta presumindo o pagamento, e sem ele os agendamentos pelo plano são cancelados. Pediu para simplificar o desfazer e decidiu que ele é recusado quando a cota já foi usada, e que o cancelamento por falta de pagamento não pode ser desfeito. Aceitou a divisão.

## Erros ou limites da IA

A migração gerada criava a chave estrangeira antes da chave única referenciada; a ordem foi corrigida à mão antes de rodar. Até a entrega seguinte, desfazer um cancelamento mantém a marca sem conferir o saldo. As telas não foram vistas no navegador.

## Como foi verificado

Os testes novos falharam antes da implementação: o da regra por falta do módulo, 5 de integração e 3 de tela. Depois, `npm run check` passou com o banco local: 363 testes no backend e 107 no frontend.

## Aula relacionada

Testes: a regra no núcleo puro, testada sem mocks, e a concorrência testada contra o banco real.
