# Datas, botões de dia, filtro, gráfico, grade e landing

- **Data:** 06/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** issues #258 a #267; PR #258: a preencher no merge

## Pedido

Pacote pedido na véspera da apresentação: gráfico de barras no Dashboard, grade de agenda, landing page no app com botão no login, filtro por barbeiro, datas em dd/mm/aaaa e botões de dia no agendamento do cliente. Lucas fechou o planejamento por `/grill-me` (RD-028) e pediu que a IA abrisse as 10 issues, implementasse cada uma, fizesse os merges e o deploy.

## O que a IA propôs

- Dividir em 10 fatias, uma issue e um PR cada, para respeitar o limite de tamanho, na ordem: datas, botões de dia, filtro, agregado por dia, gráfico, landing, botão no login, `fim` na API, grade do dia e grade de 7 dias.
- **Fatia 1 (#258):** `data.ts` com as conversões puras (`paraTexto`, `deTexto`, `mascarar`) e `CampoDeData`, um campo de texto com máscara que só avisa uma data completa e válida. Trocou o `type="date"` de "Dia", "Dia da agenda", "De" e "Até". As datas por extenso passaram a levar o ano, inclusive na confirmação de cancelamento.

## O que a equipe decidiu ou rejeitou

Lucas escolheu o campo de texto com máscara, mesmo perdendo o calendário do navegador, para garantir o formato. Aprovou a RD-028 e a atualização das decisões 1, 11 e 33 do `sistema.md`.

## Erros ou limites da IA

- Uma falha isolada em `Agenda.test.tsx` ("mostra a situação e apenas as ações permitidas") apareceu uma vez e não se repetiu em três rodadas seguintes. A causa não foi investigada.

## Como foi verificado

- Fatia 1: 17 testes novos (conversões e campo), escritos antes e vistos falhar; 226 testes do frontend passando; tipos e lint sem erro.

## Aula relacionada

Aula 4: teste de comportamento na interface, com a rede como única fronteira trocada.
