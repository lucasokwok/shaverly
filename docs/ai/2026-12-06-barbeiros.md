# Visual no app: barbeiros e sem preferência

- **Data:** 06/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#238](https://github.com/lucasokwok/shaverly/issues/238), [PR #241](https://github.com/lucasokwok/shaverly/pull/241)

## Pedido

Continuar o visual no app com a tela de Barbeiros, respeitando as boas práticas da equipe e as skills de front indicadas por João.

## O que a IA propôs

Um cartão por pessoa, com a escala, a foto (ou a inicial do nome) e o convite; Sem preferência num só formulário. No celular, um turno por linha.

## O que a equipe decidiu ou rejeitou

Vale a decisão 33 de [`docs/design/sistema.md`](../design/sistema.md). "Um turno por linha" não está no protótipo: foi proposto pela IA e aguarda a confirmação de João no PR.

## Erros ou limites da IA

- A primeira versão copiou o protótipo, e no celular os quatro horários quebravam em três e um. Só a captura de tela mostrou.
- A conferência com a skill `web-design-guidelines` levou a desligar o preenchimento automático no e-mail do convite, que é de outra pessoa.

## Como foi verificado

- 191 testes do frontend, tipos, lint e build.
- App com API e PostgreSQL locais, num banco descartável, com login falso local: 166 verificações com os quatro perfis, e a tela em 390 e 1440 px com um nome de 105 letras.
- Não verificado: o login real (Neon Auth) e o site publicado.

## Aula relacionada

Aula 2: ver a tela em uso, e não só o código, mostrou o problema.
