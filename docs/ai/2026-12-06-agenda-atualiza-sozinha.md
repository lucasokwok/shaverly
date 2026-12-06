# Agenda que se atualiza sozinha

- **Data:** 06/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#242](https://github.com/lucasokwok/shaverly/issues/242), [PR #244](https://github.com/lucasokwok/shaverly/pull/244)

## Pedido

Implementar a issue #242: o dono e o barbeiro com a Agenda aberta passam a ver o que outras pessoas agendaram ou cancelaram, sem recarregar a página.

## O que a IA propôs

A lista do dia consulta o servidor de novo a cada 30 s, só com a aba visível, e na hora em que a aba volta a ficar visível. A falha da consulta não apaga a lista nem mostra aviso. Nada muda no backend.

## O que a equipe decidiu ou rejeitou

As duas regras em aberto da issue ficaram como propostas nela: intervalo de 30 s e atualização só da lista do dia, sem Dashboard, Financeiro nem Próximos 7 dias. Lucas pediu a implementação e o merge se o CI passar; não houve outra decisão registrada.

## Erros ou limites da IA

- A consulta continua a cada 30 s também quando a Agenda está montada mas escondida por outra seção do menu (as seções ficam montadas). É uma consulta leve; não foi tratada nesta issue.
- Uma consulta de atualização que chegasse depois de uma consulta mais nova poderia sobrescrevê-la. Só a troca de dia é protegida.

## Como foi verificado

- Oito testes escritos antes e vistos falhar (seis falharam; os dois que verificam ausência de consulta passaram, como esperado sem a implementação), depois todos verdes: intervalo, cancelamento por outra pessoa, volta da aba, aba em segundo plano, cancelamento aguardando confirmação, formulário preenchido, falha da consulta e desmontagem.
- O comportamento no navegador real, com duas abas, não foi verificado.

## Aula relacionada

Aula 3: terminar antes de começar; uma fatia vertical, só frontend.
