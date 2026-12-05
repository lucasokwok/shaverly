# Protótipo das telas do sistema

- **Data:** 05/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#119](https://github.com/lucasokwok/shaverly/issues/119), [PR #129](https://github.com/lucasokwok/shaverly/pull/129)

## Pedido

João achou as telas estranhas e pediu um diagnóstico do front. Depois, pediu que as telas seguissem os padrões da "tela do bigode" (o protótipo da landing page) e que as decisões fossem tomadas por `/grill-me`. Com a base visual pronta no app, mudou o plano: o front fica num protótipo à parte, porque as funcionalidades ainda vão mudar.

## O que a IA propôs

O diagnóstico: o front não tinha nenhum CSS, e todas as seções apareciam empilhadas numa página só. A identidade de `docs/design/` só tinha sido aplicada no protótipo. Propôs três PRs no app, ordenados para não esbarrar no PR #118 do Lucas. Quando João pediu o front "mockado", perguntou se era um protótipo à parte ou o app com dados falsos, e recomendou o protótipo. No `/grill-me`, levou 16 perguntas com recomendação, tiradas do painel de demonstração do protótipo.

## O que a equipe decidiu ou rejeitou

João aceitou as 16 recomendações, registradas em [`docs/design/sistema.md`](../design/sistema.md). Entre elas: manter a agenda em lista com cartões (a grade por profissional fica para os complementos), navegação sem rotas na URL e o aviso "Sistema no ar." só quando houver problema. Escolheu o protótipo estático em `prototypes/sistema/`; a base visual já feita no app foi descartada antes de ser publicada, e o visual será aplicado ao app depois.

## Erros ou limites da IA

A primeira proposta foi feita sem conhecer o protótipo; João lembrou dele, e o plano foi refeito sobre o painel. A IA citou tabelas no histórico, mas ele é uma lista. No protótipo, inventou um aviso de saldo que o app não tem, e o trocou pela pergunta real de reserva no mesmo horário. As primeiras capturas mostraram a logo com a altura do arquivo e a tela de entrada sem centralizar; ambos foram corrigidos. As telas reais depois do login não foram vistas: passam pelo Neon Auth, um serviço externo, e a IA não digita senhas nele.

## Como foi verificado

Capturas do protótipo no Chrome sem janela, em 1280px e 600px (entrar e agenda do dono). A captura do app antes da mudança mostrou a tela de login sem estilo. O app não foi alterado.

## Aula relacionada

Aula 3: fatias verticais e PRs pequenos. Aula 2: software como produto, com o protótipo para validar a experiência antes de construir. Aula 5: design para evolução, separando o visual das funcionalidades que ainda mudam.
