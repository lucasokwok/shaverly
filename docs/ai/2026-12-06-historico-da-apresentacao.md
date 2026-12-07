# Histórico fictício da apresentação

- **Data:** 06/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#255](https://github.com/lucasokwok/shaverly/issues/255), [PR #256](https://github.com/lucasokwok/shaverly/pull/256) (1ª fatia: o gerador) e PR a preencher (2ª fatia: a gravação)

## Pedido

Dar movimento ao Dashboard, ao Histórico, à Agenda e ao Financeiro da apresentação de 07/12/2026. O sistema recusa agendar no passado, então o histórico entra por SQL, a partir de um gerador.

## O que a IA propôs

- Dividir a issue em duas fatias, para respeitar o limite de tamanho: primeiro o gerador puro com os testes, depois a gravação no banco pelo `demo:semear`.
- `nucleo/historico-da-apresentacao.ts`: gera agendamentos com uma semente fixa (mulberry32), dentro do expediente e da grade de 15 minutos, sem sobrepor o mesmo barbeiro nem o mesmo cliente, só com serviços que o barbeiro atende. No passado, 84% concluídos, 8% faltas e 8% cancelados; do dia 07/12 em diante, só agendados.
- Os 20% primeiros clientes são "habituais" e voltam mais, para o histórico de alguns clientes não ficar com um atendimento só.

## 2ª fatia: gravação no banco

- `nucleo/clientes-da-apresentacao.ts`: nomes e sobrenomes brasileiros sorteados com semente fixa (sem "Teste" nem "Fulano") e celulares na faixa `11 970`, longe dos 6 clientes reais da demo.
- O `demo:semear` passou a gravar fichas, assinaturas (ativas, uma em atraso e uma cancelada na Navalha de Ouro), os pagamentos dos ciclos e os agendamentos, com ids fixos e `onConflictDoNothing`. Quem assina usa o plano nos serviços dele enquanto o ciclo vale. O expediente do comando passou a vir de `periodosDoDia`, para não divergir do gerador.
- Resultado no Neon: Navalha de Ouro com 40 fichas, 8 assinaturas e 2.302 agendamentos (118 a partir de 07/12); Vila Mariana com 12 fichas, 2 assinaturas e 324 agendamentos; Old School só com 3 fichas.

## O que a equipe decidiu ou rejeitou

Lucas aprovou por `/grill-me` o volume (~40 clientes e 3 meses na Navalha de Ouro; ~12 e 1 mês na Vila Mariana; sem histórico na Old School), a entrada por SQL e os agendamentos futuros a partir de 07/12.

## Erros ou limites da IA

- Na 2ª fatia, os dois testes novos de `conferirDados` (assinante de plano inexistente e mais assinantes que clientes) foram escritos junto com a regra, e não antes. Os demais testes seguiram o TDD.
- O gerador da 1ª fatia deixava horários fora da grade de 15 minutos (09:40, 10:25) depois de um serviço de 40 minutos. O teste não pegou porque os serviços dele só tinham 30, 45 e 75 minutos. A IA viu na Agenda de 07/12 pelo site, reforçou o teste com um serviço de 40 minutos, viu-o falhar, corrigiu o cursor e regravou: apagou só os 2.626 agendamentos gerados (conferindo a contagem na transação) e rodou o comando de novo, com 0 fora da grade no Neon.
- Ao convidar o barbeiro pelo Playwright, o seletor XPath da IA pegou o campo de convite do card seguinte: o convite do Rafael foi gravado no Thiago. A IA percebeu pelo nome no cabeçalho depois do aceite e religou o acesso ao Rafael com um `UPDATE` condicionado ao estado, no Neon.

- `Map.groupBy` passou nos testes do Vitest, mas o `tsc` do projeto não o conhece (biblioteca configurada abaixo de ES2024). A IA trocou por um agrupamento manual.
- O gerador usa o horário de São Paulo fixo em UTC-3, correto desde 2019, mas não lê o fuso da barbearia.

## Como foi verificado

- 6 testes de unidade escritos antes e vistos falhar: determinismo, expediente e grade, sem sobreposição, serviços do barbeiro, e situações no passado e no futuro. Tipos e lint sem erro.
- Volume conferido à mão: ~2.470 agendamentos em 3 meses para 4 barbeiros.
- 2ª fatia: 10 testes de unidade (3 de clientes e 2 novos de conferência, além dos anteriores); o comando rodou duas vezes no banco local com contagens idênticas e uma vez no Neon. Dashboard, Financeiro e Planos conferidos pelo site, logado como o dono.
- Não verificado: a Agenda de 07/12 pela tela (hoje, 06/12, é domingo).

## Aula relacionada

Aula 3: o gerador não conhece banco nem relógio; a data de hoje entra como parâmetro.
