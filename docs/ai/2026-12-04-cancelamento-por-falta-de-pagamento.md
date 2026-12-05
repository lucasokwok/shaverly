# Cancelamento por falta de pagamento

- **Data:** 04/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#117](https://github.com/lucasokwok/shaverly/issues/117), [PR #118](https://github.com/lucasokwok/shaverly/pull/118)

## Pedido

Cancelar os agendamentos pelo plano do ciclo que não foi pago.

## O que a IA propôs

Poupar o atendimento já realizado quando o aviso do gateway chega depois dele; diante da discordância sobre transformá-lo em avulso, apresentou quatro alternativas. Aplicar o prazo sem tarefa agendada, na primeira consulta ou alteração depois do limite.

## O que a equipe decidiu ou rejeitou

Lucas trocou o cancelamento imediato, decidido antes, por um prazo de até 2h antes do atendimento, com aviso ao cliente. Quis cancelar mesmo com o aviso em cima da hora. Rejeitou transformar em avulso o já realizado e escolheu mantê-lo como "pelo plano · não pago".

## Erros ou limites da IA

A primeira proposta, de cancelar na recusa, não considerava o prazo para o cliente pagar. Um teste de integração dependia da ordem entre dois agendamentos no mesmo horário: passou no computador e falhou no CI, e foi corrigido. A indicação "não pago" e o aviso ao cliente ficam para a próxima entrega. As telas não foram vistas no navegador.

## Como foi verificado

Antes da implementação, 9 testes novos de regra e de integração falharam. Depois, `npm run check` passou com o banco local: 383 testes no backend e 108 no frontend. O teste de tela do cancelamento foi escrito junto com a implementação, sem ter sido visto falhar.

## Aula relacionada

Testes: o prazo é uma regra pura que recebe o relógio, testada sem esperar nem simular tempo.
