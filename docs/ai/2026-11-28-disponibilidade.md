# Expediente, horários livres e conflito

- **Data:** 28/11/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#30](https://github.com/lucasokwok/shaverly/issues/30) · [PR #31](https://github.com/lucasokwok/shaverly/pull/31)

## Pedido

Fazer o `/grill-me` sobre expediente, disponibilidade e conflito e implementar as regras.

## O que a IA propôs

Jornada por profissional vinda de dados iniciais, sem encaixe, horários de 15 em 15 minutos e, na implementação, restrição de exclusão no banco para pedidos simultâneos ([ADR 0006](../adr/0006-conflito-garantido-no-banco.md)).

## O que a equipe decidiu ou rejeitou

- Aceitou as recomendações de jornada, conflito, encaixe e grade de horários.
- **Rejeitou** agendar sem limite de antecedência: o máximo é de 7 dias depois de hoje.
- Autorizou apagar agendamentos e cadastros do banco local.

## Erros ou limites da IA

- A primeira versão confiava só na restrição de exclusão: em parte das execuções, o pedido recusado recebia erro 500 por *deadlock*. O teste, com apenas 5 repetições, passou antes; a falha apareceu em uma execução posterior, foi reproduzida e corrigida com uma trava por profissional.
- O limite de 7 dias ficou fixo no código, pois não foi pedido que fosse configurável.
- A ADR 0006 foi escrita pela IA, sem discussão prévia.
- A limpeza do banco local incluiu os registros deixados pelos testes de integração.
- Ao conferir o teste de concorrência, a restrição foi removida e recriada no banco local.
- A lista de agendamentos de uma aba não se atualiza quando outra aba grava.

## Como foi verificado

Testes escritos antes do código e vistos falhar. O teste de pedidos simultâneos falhou sem a restrição no banco e passou com ela. `npm run check` passou. Em um Chromium sem interface: domingo sem horários, e a segunda aba a disputar um horário foi recusada e recebeu a lista atualizada. O resultado do CI está no PR.

## Aula relacionada

*Decoupling Decisions and Effects* (o núcleo decide com os fatos recebidos); *Designing for Evolution*, página 13 (regra como restrição executável).
