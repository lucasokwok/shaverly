# Aviso e saldo do plano desatualizados na mesma tela

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#133](https://github.com/lucasokwok/shaverly/issues/133), [PR #134](https://github.com/lucasokwok/shaverly/pull/134)

## Pedido

Conferir as telas no navegador antes da publicação e corrigir o defeito encontrado.

## O que a IA propôs

Refazer a consulta do aviso quando a assinatura ou os agendamentos mudam, sem perder o horário escolhido. Aplicar o mesmo ao saldo do balcão, cuja desatualização a IA viu pela leitura do código.

## O que a equipe decidiu ou rejeitou

Lucas pediu a correção, com o resultado mostrado antes do PR. Ao ver o resultado, trocou o texto "Este agendamento sai pelo plano." por "Este agendamento está incluso no plano.".

## Erros ou limites da IA

A IA havia listado a limitação do aviso como aceitável ao entregar a #122; no navegador, ela aparece no próprio fluxo de demonstração. A conferência usou banco separado e um login falso, ambos locais: o Neon Auth e o Asaas não foram exercitados. O saldo do balcão não foi repetido no navegador.

## Como foi verificado

Antes da correção, os 3 testes novos de tela falharam; antes da troca do texto, falharam os 4 testes que o esperam. `npm run check` passou com o banco local: 399 testes no backend e 125 no frontend. No navegador sem janela, com o horário escolhido, "Simular pagamento" trocou o aviso de "em atraso" para o de agendamento pelo plano e manteve o horário. Essa conferência foi anterior à troca do texto.

## Aula relacionada

Testes: testes verdes não substituem usar a tela; o caso só apareceu no fluxo completo.
