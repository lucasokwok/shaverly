# Protótipo das telas menores e dos perfis

- **Data:** 05/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#138](https://github.com/lucasokwok/shaverly/issues/138)

## Pedido

Seguir com a fatia 5, a última do protótipo. No meio dela, João avisou que só conseguia ver as telas do dono: as de cliente, barbeiro e escolha da barbearia não apareciam.

## O que a IA propôs

Criar conta, completar cadastro e a faixa de sistema indisponível no cartão das telas de entrada; a agenda da subconta só com Agenda · Histórico; a do barbeiro sem menu lateral, com a logo no cabeçalho. Para o problema de navegação: a faixa do mostruário passa a ficar fixa no topo e agrupada por perfil, e os links deixam de rolar a página para baixo dela.

## O que a equipe decidiu ou rejeitou

João pediu para seguir. Não houve decisão nova: valem as decisões 2, 3, 9 e 14 de [`docs/design/sistema.md`](../design/sistema.md) e a RF-065.

## Erros ou limites da IA

Na fatia 1, a IA escreveu na tela Entrar "É cliente e ainda não tem conta?", que não existe no app; foi trocado pelo botão "Criar conta de cliente". A faixa do mostruário cresceu a cada fatia e, ao clicar num link, o navegador rolava a página até a tela e escondia a faixa: as telas de outros perfis ficavam inacessíveis para quem não sabia rolar para cima. As capturas da IA mostravam a faixa cortada, e isso não foi notado antes do aviso do João.

## Como foi verificado

Teste de cliques num Chrome controlado por script: os 16 links da faixa mostram a tela certa e a página fica no topo. Capturas no Chrome sem janela, em 1280px e 600px. Textos conferidos com `CriarConta.tsx`, `CompletarDados.tsx`, `Equipe.tsx`, `App.tsx` e `AgendaDoDia.tsx` da `main`. Nenhum arquivo de `src/` mudou.

## Aula relacionada

Aula 2: feedback de quem usa. O teste do João achou o que as capturas da IA não mostravam.
