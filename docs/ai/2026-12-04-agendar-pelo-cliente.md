# Cliente agenda para si e a conta se liga ao cadastro

- **Data:** 04/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#56](https://github.com/lucasokwok/shaverly/issues/56) / [PR #71](https://github.com/lucasokwok/shaverly/pull/71)

## Pedido

Fazer o último PR do autoagendamento: o botão Agendar, a ligação da conta ao cadastro da barbearia (RF-075) e a confirmação, com as decisões do `/grill-me` registradas na #56.

## O que a IA propôs

Reaproveitar a decisão do balcão no núcleo, com o nome e o telefone da conta e sem dependente, e fazer a ligação no mesmo passo que cria ou reaproveita o cadastro pelo telefone, preenchendo a coluna só se estiver vazia. A gravação virou uma função usada pelo balcão e pelo cliente.

## O que a equipe decidiu ou rejeitou

As decisões estão no [comentário da #56](https://github.com/lucasokwok/shaverly/issues/56#issuecomment-7396600232): ligação só pelo telefone até a RF-077; "Você já tem um agendamento neste horário."; confirmação com "Fazer outro agendamento nesta barbearia" (pedido do João) e "Voltar às barbearias".

## Erros ou limites da IA

- De novo, a barra de `\s` sumiu ao gravar um teste por script; a IA conferiu a linha e corrigiu antes de rodar.
- Um script de edição falhou por quebras de linha misturadas no arquivo; nada foi gravado, e a IA refez com o editor.
- Não testado no endereço publicado. A migração 0009 precisa ser aplicada no Neon depois do merge.

## Como foi verificado

Os testes novos falharam antes da implementação: 3 de integração (a rota respondia 404) e 2 na tela (sem o botão Agendar). Depois: tipos e lint sem erro, build ok, backend 247/247 (`--maxWorkers=2`), frontend 72/72. Os testes do balcão continuaram verdes com a gravação compartilhada.

## Aula relacionada

*Functional Core / Imperative Shell* (a regra do agendamento continua no núcleo, reaproveitada pelo cliente); *Testing Strategies and TDD*; *Segurança e qualidade* (o nome e o telefone vêm da conta, não do formulário).
