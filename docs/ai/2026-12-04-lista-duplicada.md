# Lista duplicada depois de agendar

- **Data:** 04/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#91](https://github.com/lucasokwok/shaverly/issues/91), [PR #92](https://github.com/lucasokwok/shaverly/pull/92)

## Pedido

Testar no navegador as entregas da prioridade 3 antes da publicação.

## O que a IA propôs

Um script descartável com Playwright, fora do repositório, contra um banco local novo e o Neon Auth. O teste achou a lista do cliente duplicada depois de agendar, por duas `key` iguais. A correção dá nomes diferentes às duas.

## O que a equipe decidiu ou rejeitou

- Lucas pediu o teste.

## Erros ou limites da IA

- O defeito existia desde o #73 e passou pelos testes automatizados, que não contavam as listas depois de agendar.
- O teste criou contas fictícias `fumaca-*@shaverly.example` no serviço de login, sem acesso à equipe.

## Como foi verificado

O teste novo falhou antes da correção. Depois, `npm run check`, e o roteiro no Chromium passou nos 14 passos: busca, cliente novo, agendamento no balcão, conta de cliente, favorita, agendamento e cancelamento pelo cliente e busca pelo login.

## Aula relacionada

*Architectural Feedback*: o teste de ponta a ponta achou o que os testes de componente não cobriam.
