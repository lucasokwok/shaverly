# Cliente novo no balcão

- **Data:** 04/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#87](https://github.com/lucasokwok/shaverly/issues/87), [PR #88](https://github.com/lucasokwok/shaverly/pull/88)

## Pedido

Terceira parte da busca no balcão: cadastrar quem não foi encontrado.

## O que a IA propôs

Cadastro com e-mail e ligação pelo e-mail, como na RF-075. Ao detalhar, levantou casos novos: e-mail repetido e a ficha ligada a uma conta de outro telefone.

## O que a equipe decidiu ou rejeitou

- Lucas **abandonou a ligação por e-mail** pela complexidade, revertendo a decisão do mesmo dia (RD-022).
- Escolheu a ficha só com nome e telefone, como a IA recomendou.

## Erros ou limites da IA

- Antes de pedir a decisão da RD-021, a IA não tinha conferido que a área do cliente procura a ficha pelo telefone, o que ampliava o trabalho da ligação por e-mail.

## Como foi verificado

Testes da rota e da tela falharam antes da implementação. Depois, `npm run check` no banco local. Não testado em navegador contra a API real.

## Aula relacionada

*Engineering Shared Understanding*: detalhar os casos mudou a decisão antes do código.
