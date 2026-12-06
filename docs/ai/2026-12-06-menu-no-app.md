# Visual no app: menu e uma seção por vez

- **Data:** 06/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#219](https://github.com/lucasokwok/shaverly/issues/219), [PR #221](https://github.com/lucasokwok/shaverly/pull/221)

## Pedido

Continuar a aplicação do visual no app: o menu de cada perfil, como no protótipo.

## O que a IA propôs

Uma moldura com menu, título e Sair, e uma seção por vez. As outras seções continuam montadas e escondidas, para trocar sem perder o que foi digitado.

## O que a equipe decidiu ou rejeitou

Valem as decisões 3, 5, 7, 8, 29 e 30 de [`docs/design/sistema.md`](../design/sistema.md). O Financeiro, que entrou no app depois delas, ficou no menu do dono.

## Erros ou limites da IA

- O roteiro de cliques parou duas vezes, porque procurava as seções antes de abri-las pelo menu. As falhas em cascata foram conferidas antes de serem atribuídas ao roteiro.
- Os agendamentos ainda são uma linha de texto com botões, sem selo de situação, e o cliente ainda não tem menu.

## Como foi verificado

- Testes do frontend, tipos, lint e build. Os testes que procuravam uma seção na página passaram a abri-la pelo menu; um teste novo cobre a troca de seção sem perder o digitado.
- App com API e PostgreSQL locais, num banco descartável, com login falso local e pagamento simulado: cliques nos quatro perfis. As 10 falhas que restaram vêm de dados que o próprio roteiro já tinha alterado ou da forma de comparar textos.
- Capturas de todas as seções em 1440 e 390 px, sem rolagem horizontal da página.
- Não verificado: o login real (Neon Auth) e o site publicado.

## Aula relacionada

Aula 3: uma fatia pequena e utilizável por vez.
