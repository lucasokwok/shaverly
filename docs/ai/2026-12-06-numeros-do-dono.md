# Visual no app: dashboard, financeiro e assinantes

- **Data:** 06/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#234](https://github.com/lucasokwok/shaverly/issues/234), [PR #235](https://github.com/lucasokwok/shaverly/pull/235)

## Pedido

Continuar o visual no app: as telas de números do dono.

## O que a IA propôs

Os totais em indicadores e as tabelas numa caixa que rola sozinha quando não cabe. O barbeiro vê só os indicadores, porque a tabela dele teria uma linha.

## O que a equipe decidiu ou rejeitou

Valem as decisões 32 e 33 de [`docs/design/sistema.md`](../design/sistema.md), e a 35, decidida por João na #212. Os títulos das colunas dos assinantes são os do protótipo.

## Erros ou limites da IA

- O roteiro no navegador esperava "a data está fora do ciclo" para uma assinatura ativa. Pela RD-023, o ciclo seguinte já conta no plano. O app estava certo; o roteiro passou a conferir a regra.
- O roteiro cancelava "o primeiro agendamento da lista", e dois tinham o mesmo horário. O resultado variava.

## Como foi verificado

- Testes do frontend, tipos, lint e build.
- App com API e PostgreSQL locais, num banco descartável, com login falso local: 166 verificações com dono, balcão, barbeiro e cliente, incluindo os períodos, as recusas e o isolamento entre barbearias.
- Capturas em 390 e 1440 px.
- Não verificado: o login real (Neon Auth) e o site publicado.

## Aula relacionada

Aula 9: um teste instável esconde defeitos; a causa foi corrigida, não a repetição.
