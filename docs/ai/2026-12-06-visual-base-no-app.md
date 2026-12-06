# Visual no app: identidade e telas de entrada

- **Data:** 06/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#218](https://github.com/lucasokwok/shaverly/issues/218), [PR #220](https://github.com/lucasokwok/shaverly/pull/220)

## Pedido

Levar o visual do protótipo para o app, em partes, começando pela base, pelo menu e pelo login.

## O que a IA propôs

- `estilo.css` com os tokens e um estilo para cada elemento comum (botão, campo, aviso, lista e tabela). Assim, as telas ainda não refinadas já recebem a identidade.
- `Moldura.tsx`, com a logo e o cartão das telas de entrada.
- O aviso do sistema só quando há problema.

## O que a equipe decidiu ou rejeitou

João aceitou a ordem: base, menu e login; agenda e agendamento; área do cliente; demais telas do dono. Valem as decisões 2, 9, 12, 14 e 15 de [`docs/design/sistema.md`](../design/sistema.md).

## Erros ou limites da IA

- A IA fez base e menu juntos e passou de 500 linhas (187 são as licenças das fontes). O trabalho foi dividido em dois PRs; o menu vem no seguinte.
- Depois do login, todas as seções ainda aparecem na mesma página, já com a identidade.

## Como foi verificado

- Testes do frontend, tipos, lint e build, com um teste novo: nenhum aviso com o sistema no ar.
- App com API e PostgreSQL reais, num banco descartável, com login falso local e pagamento simulado: login, criar conta e a entrada de cada perfil, com capturas em 1440 e 390 px, sem rolagem horizontal da página.
- Não verificado: o login real (Neon Auth) e o site publicado.

## Aula relacionada

Aula 3: uma fatia pequena e utilizável por vez.
