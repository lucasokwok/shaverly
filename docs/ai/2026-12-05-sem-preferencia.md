# Agendamento sem preferência de profissional

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#166](https://github.com/lucasokwok/shaverly/issues/166), PRs [#167](https://github.com/lucasokwok/shaverly/pull/167) (critério), [#168](https://github.com/lucasokwok/shaverly/pull/168) (API) e [#169](https://github.com/lucasokwok/shaverly/pull/169) (telas)

## Pedido

Implementar da prioridade 6 o agendamento sem preferência e o destaque, depois ampliado com fotos, barbeiros, escala e convite por e-mail. Instalar a skill do Playwright para validar no site.

## O que a IA propôs

Fechar as regras em várias rodadas; recusar a conversão automática de conta por e-mail ou exigir um código presencial; avaliar o convite do Neon Auth; instalar o `@playwright/cli` da Microsoft para o usuário, fora do repositório.

## O que a equipe decidiu ou rejeitou

Lucas quis a conversão por e-mail, aceitando o risco, só com e-mail nunca usado; quis a escala editável por barbeiro; não quis horário-limite. Pediu todas as issues de uma vez e voltou atrás para não contrariar o `AGENTS.md`.

## Erros ou limites da IA

A IA havia dito que o convite por e-mail exigiria contratar um serviço, sem conferir que o Neon Auth tem um, em beta; corrigiu depois de pesquisar. A contagem do critério é lida antes da gravação: dois pedidos simultâneos podem ver os mesmos números.

## Como foi verificado

Antes da implementação, falharam 9 testes de integração e o arquivo de testes da regra, que não carregava. Antes das telas, falharam 3 testes de tela e o arquivo do critério. `npm run check` passou com o banco local: 494 testes no backend e 150 no frontend. Com o Playwright, num banco separado e login falso locais, o critério ficou gravado, "Sem preferência" apareceu primeiro e sem vir marcada, e dois agendamentos no mesmo horário ficaram com barbeiros diferentes, sem erro no console. Antes desta entrega, o site publicado foi aberto como dono. A entrega foi dividida em três PRs: critério, agendamento e telas.

## Aula relacionada

Arquitetura: o sorteio entra no núcleo como um valor, e a regra continua testável sem aleatoriedade.
