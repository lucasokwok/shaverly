# Aviso de não pagamento e atendimento "pelo plano · não pago"

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#120](https://github.com/lucasokwok/shaverly/issues/120), [PR #121](https://github.com/lucasokwok/shaverly/pull/121)

## Pedido

Fazer o merge do PR #118 e seguir para a entrega seguinte, que as regras anteriores já descreviam: mostrar ao cliente os agendamentos ameaçados e marcar o atendimento que ficou sem pagamento.

## O que a IA propôs

Mostrar "pelo plano · não pago" também na agenda do dia, sem preço. Acrescentar botões de simulação à assinatura ativa e à em atraso, pois sem eles o não pagamento não poderia ser provocado pela tela. Calcular a indicação na leitura, com a mesma função pura que decide o cancelamento.

## O que a equipe decidiu ou rejeitou

Lucas aceitou as duas propostas.

## Erros ou limites da IA

As telas não foram vistas no navegador. Como só se agenda até 7 dias à frente, mostrar o aviso ao vivo exige uma assinatura perto do fim do ciclo.

## Como foi verificado

Antes da implementação de cada parte, falharam 3 testes de regra, 2 de integração e 3 de tela. O quarto teste de tela, sem simulação com um gateway real, já passava, por conferir uma ausência. Depois, `npm run check` passou com o banco local: 388 testes no backend e 112 no frontend.

## Aula relacionada

Testes: a indicação e o cancelamento saem da mesma regra pura, testada sem banco nem relógio.
