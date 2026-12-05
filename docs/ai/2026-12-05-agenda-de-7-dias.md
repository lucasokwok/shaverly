# Agenda de 7 dias do barbeiro

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [issue #183](https://github.com/lucasokwok/shaverly/issues/183) / [PR #184](https://github.com/lucasokwok/shaverly/pull/184)

## Pedido

Verificar os dois itens que faltavam da RD-026 (agenda de 7 dias e fotos), conferir se o planejamento da agenda estava fechado e implementá-la primeiro.

## O que a IA propôs

Quatro perguntas antes do código: o período da comissão, o lugar da seção, quem a vê e o conteúdo dos dias. Na implementação, reaproveitar a consulta do dia e o endpoint do desempenho.

## O que a equipe decidiu ou rejeitou

Comissão do mês atual; seção acima da agenda por dia; somente o perfil barbeiro. **Preferiu mostrar sempre os 7 dias**, e não só os dias com horário, que era a recomendação da IA.

## Erros ou limites da IA

Uma primeira execução dos testes de tela teve uma falha em "atualiza a lista depois de agendar", que não se repetiu no `npm run check` nem em cinco execuções seguidas; a causa não foi investigada. No navegador, a comissão só foi vista zerada.

## Como foi verificado

Testes da regra, da permissão, da rota e da tela escritos antes do código e vistos falhar. `npm run check` com o banco local: 545 testes no backend e 163 no frontend. No navegador, com banco local e um login de teste local: o barbeiro viu os 7 dias, com três horários marcados nos dias certos.

## Aula relacionada

Engineering Shared Understanding: as perguntas antes do código fecharam o que a decisão original deixava em aberto.
