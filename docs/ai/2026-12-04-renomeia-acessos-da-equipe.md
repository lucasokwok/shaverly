# Renomeia a tabela de acesso da equipe

- **Data:** 04/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#79](https://github.com/lucasokwok/shaverly/issues/79), [PR #80](https://github.com/lucasokwok/shaverly/pull/80)

## Pedido

Corrigir os nomes de tabelas que se confundiam, e mergear o PR da renomeação.

## O que a IA propôs

Renomear `liberacoes_de_acesso` para `acessos_da_equipe` e `cadastros_de_clientes` para `fichas_de_clientes`, em dois PRs. A conta de cliente mantém o nome.

## O que a equipe decidiu ou rejeitou

- Lucas rejeitou `clientes` para quem tem login, porque a equipe também faz login.
- Aceitou os nomes finais e pediu o merge sem esperar revisão.

## Erros ou limites da IA

- Propôs nomes que ela mesma reviu (`contas_de_acesso`, `clientes`, `perfis_de_clientes`).

## Como foi verificado

A migração `0012` foi lida: renomeia a tabela e recria as restrições, sem apagar dados. `npm run check` no banco local, que já tinha linhas na tabela. **Não aplicada no Neon.**

## Aula relacionada

*Engineering Shared Understanding*: linguagem ubíqua.
