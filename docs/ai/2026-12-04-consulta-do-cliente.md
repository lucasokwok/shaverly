# Área do cliente: consulta dos próprios agendamentos

- **Data:** 04/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#72](https://github.com/lucasokwok/shaverly/issues/72) / [PR #73](https://github.com/lucasokwok/shaverly/pull/73)

## Pedido

Seguir com a área do cliente (RD-017), com perguntas antes do código.

## O que a equipe decidiu ou rejeitou

- Decisões na [#72](https://github.com/lucasokwok/shaverly/issues/72): consulta pelo telefone da conta, tudo na tela da barbearia, próximos e histórico, dois PRs.
- Para registrar quem cancelou, João propôs trocar as situações por IDs numa tabela de situações. A IA mostrou que isso mexe em 19 arquivos e nas regras já testadas, a dois dias do congelamento, e recomendou uma coluna "cancelado por" agora, com a tabela de IDs como melhoria futura. João aceitou a recomendação.
- João pediu para empilhar este PR na fila do autoagendamento, que ainda não tinha revisão.

## Erros ou limites da IA

- A primeira versão da função do núcleo não passou nos tipos: `situacaoAtual` pedia o registro inteiro, embora use só a situação e o fim. A assinatura foi estreitada.

## Como foi verificado

Os testes novos falharam antes da implementação: 3 de unidade (o módulo não existia), 2 de integração (a rota respondia 404) e 3 na tela. Depois: tipos e lint sem erro, build ok, backend 252/252 (`--maxWorkers=2`), frontend 75/75.

## Aula relacionada

*Functional Core / Imperative Shell* (a separação entre próximos e histórico é uma função pura, testada sem mocks); *Testing Strategies and TDD*; *Design para evolução* (a tabela de situações ficou como decisão futura, com ADR).
