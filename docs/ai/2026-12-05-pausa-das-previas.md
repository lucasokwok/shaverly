# Pausa das prévias da Vercel

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [issue #187](https://github.com/lucasokwok/shaverly/issues/187) / [PR #188](https://github.com/lucasokwok/shaverly/pull/188)

## Pedido

Verificar por que a Vercel recusou uma prévia e se o push na `main` ainda publica; depois, pausar as prévias.

## O que a IA propôs

Desligar a publicação automática de todas as branches no `vercel.json`.

## O que a equipe decidiu ou rejeitou

Pausar as prévias e só retomar quando Lucas informar.

## Erros ou limites da IA

A IA tinha sugerido conferir a agenda de 7 dias no site logo após o merge, mas o merge na `main` não publica. Também enviou commits separados em sequência, cada um gastando uma prévia. Não foi verificado se a publicação manual está bloqueada pela mesma cota.

## Como foi verificado

Consulta só de leitura às publicações da Vercel: as 100 mais recentes cobriam de 11h35 a 18h10, 93 prévias automáticas e 7 de produção manuais, e havia mais antes disso. No site publicado, a rota da agenda de 7 dias respondia 404.

## Aula relacionada

Software as a Product: a entrega só termina quando chega a quem usa, e a publicação tem limites a acompanhar.
