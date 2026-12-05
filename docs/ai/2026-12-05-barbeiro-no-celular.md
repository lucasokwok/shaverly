# Telas do barbeiro no celular

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#197](https://github.com/lucasokwok/shaverly/issues/197), [PR #198](https://github.com/lucasokwok/shaverly/pull/198)

## Pedido

Protótipo das telas do barbeiro pensadas para o celular, em HTML e CSS com dados fictícios.

## O que a IA propôs

`barbeiro.html`, com a Agenda (botões grandes e a confirmação de cancelamento), Próximos 7 dias com a comissão em destaque e o Dashboard em indicadores, com e sem atendimentos.

## O que a equipe decidiu ou rejeitou

Lucas aceitou o layout proposto no planejamento (ver [direcionamentos](2026-12-05-direcionamentos-e-elementos.md)). As telas ainda não foram revisadas pela equipe.

## Erros ou limites da IA

- As telas são estáticas: os botões só trocam de tela, e o período não muda os números.
- Os valores são fictícios e não saem da regra de comissão do sistema.

## Como foi verificado

Chromium controlado por script em 390 px e 1440 px, em todas as telas: sem rolagem horizontal na página, sem imagens quebradas, sem erros e sem `<script>`. Capturas conferidas pela IA. Nenhum aparelho real foi usado.

## Aula relacionada

Aula 2: protótipo como forma barata de obter feedback antes de construir.
