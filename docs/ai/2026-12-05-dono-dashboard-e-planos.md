# Dashboard, planos e assinantes do dono no computador

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#199](https://github.com/lucasokwok/shaverly/issues/199), [PR #200](https://github.com/lucasokwok/shaverly/pull/200)

## Pedido

Protótipo das telas de gestão do dono pensadas para o computador, em HTML e CSS com dados fictícios.

## O que a IA propôs

`dono.html`, com o menu de seis itens, o Dashboard (indicadores e tabela, sem gráficos, com e sem atendimentos), os Planos com desativar e reativar e os Assinantes em tabela, com e sem assinantes.

## O que a equipe decidiu ou rejeitou

Lucas aceitou o layout proposto no planejamento (ver [direcionamentos](2026-12-05-direcionamentos-e-elementos.md)). As telas ainda não foram revisadas pela equipe.

## Erros ou limites da IA

- As telas são estáticas: o período e a ordenação não mudam os dados.
- No menu, Barbeiros e Serviços ainda não levam a uma tela; entram na issue seguinte.
- Os valores são fictícios e não saem da regra de comissão do sistema.

## Como foi verificado

Chromium controlado por script em 390 px e 1440 px, em todas as telas: sem rolagem horizontal na página, sem imagens quebradas, sem erros e sem `<script>`. Capturas conferidas pela IA. Nenhum aparelho real foi usado.

## Aula relacionada

Aula 2: protótipo como forma barata de obter feedback antes de construir.
