# Visual no app: cartões de agendamento

- **Data:** 06/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#222](https://github.com/lucasokwok/shaverly/issues/222), [PR #223](https://github.com/lucasokwok/shaverly/pull/223)

## Pedido

Depois do menu, seguir para a agenda, a tela que mais aparece na demonstração.

## O que a IA propôs

Um só componente, `CartaoDeAgendamento`, para a agenda, o histórico, os próximos 7 dias e os agendamentos do cliente. O formulário de novo agendamento ficou para o PR seguinte.

## O que a equipe decidiu ou rejeitou

Valem as decisões 10, 11, 14, 15 e 32 de [`docs/design/sistema.md`](../design/sistema.md).

## Erros ou limites da IA

- No celular, o selo "Cancelado por falta de pagamento" espremia os dados do cartão. Apareceu só na captura de tela; os testes passavam.
- 14 testes procuravam a situação no meio da frase. Ela foi para o selo, e os testes passaram a ler o cartão; nenhum dado deixou de ser conferido.

## Como foi verificado

- Testes do frontend, tipos, lint e build.
- App com API e PostgreSQL locais, num banco descartável, com login falso local: registrar e desfazer falta, cancelar com confirmação, voltar, desfazer, histórico e dia vazio.
- Capturas em 390 e 1440 px, sem rolagem lateral e com botões de ao menos 44 px no celular.
- Não verificado: o login real (Neon Auth) e o site publicado.

## Aula relacionada

Aula 9: os testes conferem o comportamento; o visual precisou ser visto.
