# Direcionamentos das telas e página de elementos

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#193](https://github.com/lucasokwok/shaverly/issues/193), [PR #194](https://github.com/lucasokwok/shaverly/pull/194)

## Pedido

Lucas pediu direcionamentos para as telas, separados por tipo de usuário (cliente e barbeiro mais no celular, balcão e dono mais no computador), protótipos em HTML e CSS com dados fictícios e uma página com os elementos usados nas telas, antes de aplicar o visual ao app.

## O que a IA propôs

Antes de planejar, a IA achou as branches de João para #149 e #155, sem PR. Depois fez duas rodadas de `/grill-me` (14 perguntas). Daí saíram as decisões 28 a 34 de [`docs/design/sistema.md`](../design/sistema.md), `componentes.html` e `elementos.css`.

## O que a equipe decidiu ou rejeitou

Lucas aceitou todas as recomendações: aproveitar o trabalho de João, manter o JavaScript só nos fluxos de #149 e #155 e fazer o resto em HTML e CSS, barra inferior no celular, menu do dono com seis itens, nenhuma tela com função nova, dashboard sem gráficos e sete fatias de entrega.

## Erros ou limites da IA

- Na pergunta sobre a barra inferior, a IA chamou as seções do barbeiro de "Hoje" e "Desempenho"; ao conferir o código, corrigiu para os nomes do app.
- Na primeira versão da página, o cartão cancelado mostrava a confirmação de cancelamento, e os campos ficavam desalinhados ao lado de um campo com erro. As capturas mostraram os dois.
- As fotos dos profissionais são representadas pela inicial; não há foto fictícia.

## Como foi verificado

Chromium controlado por script, em 390 px e 1440 px: sem rolagem horizontal na página, sem imagens quebradas, sem erros, sem `<script>` e com a escolha de horário marcável. Capturas conferidas pela IA. Nenhum arquivo de `src/` mudou.

## Aula relacionada

Aula 2: protótipo como forma barata de obter feedback antes de construir.
