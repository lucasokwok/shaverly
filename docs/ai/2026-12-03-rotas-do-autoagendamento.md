# Rotas do autoagendamento: escolha de barbearia, serviço e horário

- **Data:** 03/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#56](https://github.com/lucasokwok/shaverly/issues/56) / [PR #69](https://github.com/lucasokwok/shaverly/pull/69)

## Pedido

Começar o autoagendamento (RF-074 e RF-075) pelo `shaverly-fluxo`, com `/grill-me` antes do código.

## O que a IA propôs

Dez perguntas em três rodadas, registradas num [comentário na #56](https://github.com/lucasokwok/shaverly/issues/56#issuecomment-7396600232): dois PRs (escolher o horário; agendar e ligar ao cadastro), quem pode usar as rotas, mensagens, confirmação, ordem das escolhas.

## O que a equipe decidiu ou rejeitou

- João aprovou a ligação só pelo telefone por enquanto, depois de pedir uma explicação com exemplo: o cadastro da barbearia ainda não tem e-mail.
- João acrescentou à confirmação o botão "Fazer outro agendamento nesta barbearia".
- João pediu para registrar como futuro a duração do serviço variando por barbeiro, sem pensar nisso agora.
- Quando o primeiro PR passou de 300 linhas, João escolheu dividi-lo: este PR traz as rotas, e a tela vem no seguinte.

## Erros ou limites da IA

- Um teste novo esperava o horário no formato `2026-12-01T09:00`; a rota devolve `09:00`. Corrigido no teste, sem mudar o comportamento.
- A IA estimou o PR de escolha em cerca de 250 linhas; só as rotas e os testes deram 266. A estimativa não considerou o tamanho dos testes de integração.

## Como foi verificado

Os 6 testes de integração novos falharam antes da implementação (as rotas respondiam 404). Depois: tipos e lint sem erro, build ok, backend 244/244 (`--maxWorkers=2`), frontend 67/67. A consulta de horários da equipe passou a usar a mesma função, e os testes dela continuaram verdes.

## Aula relacionada

*Requisitos e domínio na era da IA* (`/grill-me`, decisões registradas na issue e na RD-019); *Testing Strategies and TDD*; *Beyond the Code Factory* (lote pequeno: o PR foi dividido ao passar de 300 linhas); *Segurança e qualidade* (perfil verificado no backend).
