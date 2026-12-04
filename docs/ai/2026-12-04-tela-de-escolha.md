# Tela do cliente para escolher barbearia, serviço e horário

- **Data:** 04/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#56](https://github.com/lucasokwok/shaverly/issues/56) / [PR #70](https://github.com/lucasokwok/shaverly/pull/70)

## Pedido

Fazer a tela de escolha do autoagendamento (RF-074), sobre as rotas do PR #69, com as decisões do `/grill-me` registradas na #56.

## O que a equipe decidiu ou rejeitou

- João achou estranho o aviso provisório sobre o agendamento, que parecia adiar a funcionalidade. Ficou "A confirmação do agendamento chega na próxima entrega.", apagado pelo PR seguinte.
- O botão "Voltar às barbearias" fica visível durante a escolha.

## Erros ou limites da IA

- Uma edição do teste caiu no primeiro trecho igual do arquivo, em outro teste. O teste errado falhou, e a IA moveu as linhas para o lugar certo antes de implementar.
- Ao normalizar o espaço fixo do "R$" no teste, a IA gravou o caractere literal três vezes (pelo `node`, pelo editor e pelo `sed`); o lint acusou. Ficou `\s`, que também reconhece o espaço fixo.

## Como foi verificado

Os testes novos falharam antes da implementação. Depois: tipos e lint sem erro, build ok, frontend 70/70.

## Aula relacionada

*Testing Strategies and TDD*; *Design para evolução* (a escolha de horário do balcão passou a aceitar de onde buscar, em vez de copiar o componente).
