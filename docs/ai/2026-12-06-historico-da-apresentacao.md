# Histórico fictício da apresentação (gerador)

- **Data:** 06/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#255](https://github.com/lucasokwok/shaverly/issues/255), PR a preencher (1ª fatia: o gerador)

## Pedido

Dar movimento ao Dashboard, ao Histórico, à Agenda e ao Financeiro da apresentação de 07/12/2026. O sistema recusa agendar no passado, então o histórico entra por SQL, a partir de um gerador.

## O que a IA propôs

- Dividir a issue em duas fatias, para respeitar o limite de tamanho: primeiro o gerador puro com os testes, depois a gravação no banco pelo `demo:semear`.
- `nucleo/historico-da-apresentacao.ts`: gera agendamentos com uma semente fixa (mulberry32), dentro do expediente e da grade de 15 minutos, sem sobrepor o mesmo barbeiro nem o mesmo cliente, só com serviços que o barbeiro atende. No passado, 84% concluídos, 8% faltas e 8% cancelados; do dia 07/12 em diante, só agendados.
- Os 20% primeiros clientes são "habituais" e voltam mais, para o histórico de alguns clientes não ficar com um atendimento só.

## O que a equipe decidiu ou rejeitou

Lucas aprovou por `/grill-me` o volume (~40 clientes e 3 meses na Navalha de Ouro; ~12 e 1 mês na Vila Mariana; sem histórico na Old School), a entrada por SQL e os agendamentos futuros a partir de 07/12.

## Erros ou limites da IA

- `Map.groupBy` passou nos testes do Vitest, mas o `tsc` do projeto não o conhece (biblioteca configurada abaixo de ES2024). A IA trocou por um agrupamento manual.
- O gerador usa o horário de São Paulo fixo em UTC-3, correto desde 2019, mas não lê o fuso da barbearia.

## Como foi verificado

- 6 testes de unidade escritos antes e vistos falhar: determinismo, expediente e grade, sem sobreposição, serviços do barbeiro, e situações no passado e no futuro. Tipos e lint sem erro.
- Volume conferido à mão: ~2.470 agendamentos em 3 meses para 4 barbeiros.
- Não verificado: a gravação no banco (próxima fatia).

## Aula relacionada

Aula 3: o gerador não conhece banco nem relógio; a data de hoje entra como parâmetro.
