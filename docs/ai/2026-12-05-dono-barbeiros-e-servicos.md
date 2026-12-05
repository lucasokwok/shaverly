# Barbeiros, serviços e sem preferência do dono

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#201](https://github.com/lucasokwok/shaverly/issues/201), [PR #202](https://github.com/lucasokwok/shaverly/pull/202)

## Pedido

Completar as telas de gestão do dono no protótipo, em HTML e CSS com dados fictícios.

## O que a IA propôs

Em `dono.html`, um cartão por barbeiro com escala, foto e convite nos três estados, o cadastro de um novo, o Sem preferência na mesma tela, e os Serviços em tabela, com o quadro de edição e o novo serviço.

## O que a equipe decidiu ou rejeitou

Lucas aceitou o layout proposto no planejamento (ver [direcionamentos](2026-12-05-direcionamentos-e-elementos.md)). As telas ainda não foram revisadas pela equipe.

## Erros ou limites da IA

- As telas são estáticas: marcar um dia não mostra nem esconde os turnos.
- O quadro de edição aparece para um serviço só, como exemplo.

## Como foi verificado

Chromium controlado por script em 390 px e 1440 px, em todas as telas do dono: sem rolagem horizontal na página, sem imagens quebradas, sem erros e sem `<script>`. Capturas conferidas pela IA.

## Aula relacionada

Aula 2: protótipo como forma barata de obter feedback antes de construir.
