# Desativar e reativar planos

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#144](https://github.com/lucasokwok/shaverly/issues/144), [PR #146](https://github.com/lucasokwok/shaverly/pull/146)

## Pedido

Seguir para a próxima prioridade: desativar e reativar planos (RF-078).

## O que a IA propôs

O plano desativado some para o cliente; quem já assinou não é afetado, e a pendente ainda pode ser paga; o dono vê uma lista só, com a marca e o botão no próprio plano, sem confirmação.

## O que a equipe decidiu ou rejeitou

Lucas perguntou como seria a reativação e, depois da explicação com um exemplo de tela, aceitou as propostas.

## Erros ou limites da IA

A branch parte da pilha do cancelamento, para a numeração das migrações não colidir; por isso entra depois dela. As telas não foram vistas no navegador.

## Como foi verificado

Antes da implementação, falharam 4 testes do backend e 2 de tela. O teste da assinatura pendente de um plano desativado já passava antes, porque sem a rota o plano não chegava a ser desativado. `npm run check` passou com o banco local: 420 testes no backend e 130 no frontend.

## Aula relacionada

Requisitos: uma regra de uma linha ("o plano é desativado") ainda deixava em aberto o que acontece com quem está no meio da assinatura.
