# Busca no balcão: API

- **Data:** 04/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#83](https://github.com/lucasokwok/shaverly/issues/83), [PR #84](https://github.com/lucasokwok/shaverly/pull/84)

## Pedido

Finalizar a prioridade 3, começando pela busca no balcão.

## O que a IA propôs

Quatro partes: API da busca, tela, cadastro com e-mail e ligação, e barbearia favorita. A filtragem ficou no núcleo puro, sobre as fichas da barbearia. Escolha da IA, a confirmar: a lista aparece quando algum campo tem 3 caracteres, e então todos os preenchidos valem; não há limite de resultados.

## O que a equipe decidiu ou rejeitou

- Ligar a conta à ficha pelo e-mail, aceitando o risco, contra a recomendação da IA (RD-021).
- Exigir telefone na ficha criada no balcão, como a IA recomendou.

## Erros ou limites da IA

- A busca carrega todas as fichas da barbearia a cada pedido; serve ao volume de uma demonstração, não foi medida em volume grande.

## Como foi verificado

Testes do núcleo, da rota, do isolamento e das permissões falharam antes da implementação. Depois, `npm run check` no banco local. A tela ainda não existe.

## Aula relacionada

*Secure Systems Architecture*: busca limitada à barbearia e verificada no backend.
