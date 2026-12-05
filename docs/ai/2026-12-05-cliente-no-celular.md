# Telas do cliente no celular

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#195](https://github.com/lucasokwok/shaverly/issues/195), [PR #196](https://github.com/lucasokwok/shaverly/pull/196)

## Pedido

Protótipo das telas do cliente pensadas para o celular, em HTML e CSS com dados fictícios, dentro do plano fechado com Lucas (ver [direcionamentos](2026-12-05-direcionamentos-e-elementos.md)).

## O que a IA propôs

`cliente.html`, com a escolha da barbearia, o Agendar numa página só, a confirmação, Meus agendamentos, o cancelamento, os Planos e três estados da assinatura, com a barra fixa embaixo e os textos do app.

## O que a equipe decidiu ou rejeitou

Lucas aceitou o layout proposto no planejamento (decisões 28, 29 e 31). As telas ainda não foram revisadas pela equipe.

## Erros ou limites da IA

- As telas são estáticas: os cliques só trocam de tela, e as escolhas não mudam o aviso do plano.
- O dia usa o calendário do navegador, cuja aparência muda de aparelho para aparelho.

## Como foi verificado

Chromium controlado por script em 390 px e 1440 px, em todas as telas: sem rolagem horizontal, sem imagens quebradas, sem erros e sem `<script>`. Capturas conferidas pela IA. Nenhum aparelho real foi usado.

## Aula relacionada

Aula 2: protótipo como forma barata de obter feedback antes de construir.
