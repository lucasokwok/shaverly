# Balcão e entrada do barbeiro convidado

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#203](https://github.com/lucasokwok/shaverly/issues/203), [PR #204](https://github.com/lucasokwok/shaverly/pull/204)

## Pedido

Completar o protótipo com o agendamento do balcão como o app faz hoje e a entrada do barbeiro convidado.

## O que a IA propôs

`balcao.html`, com a busca do cliente (com e sem resultado), o cliente novo, os detalhes com a escolha pela foto e o agendamento salvo; e a tela "Sou barbeiro convidado" em `barbeiro.html`. A fatia não estava na tabela do planejamento: a IA a acrescentou ao ver que as decisões 30 e 34 ficariam sem essas telas.

## O que a equipe decidiu ou rejeitou

Lucas aceitou o layout proposto no planejamento (ver [direcionamentos](2026-12-05-direcionamentos-e-elementos.md)). As telas ainda não foram revisadas pela equipe.

## Erros ou limites da IA

- As telas são estáticas: a busca não filtra.
- O `index.html` mantém o agendamento do balcão em uma etapa só (fatia 1); o fluxo em duas etapas do app aparece em `balcao.html`.

## Como foi verificado

Chromium controlado por script em 390 px e 1440 px, em todas as telas: sem rolagem horizontal na página, sem imagens quebradas, sem erros e sem `<script>`. Capturas conferidas pela IA. Nenhum aparelho real foi usado.

## Aula relacionada

Aula 2: protótipo como forma barata de obter feedback antes de construir.
