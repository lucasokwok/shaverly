# Adapter Asaas: iniciar e abandonar a assinatura

- **Data:** 04/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code, com um subagente para ler a documentação do Asaas
- **Issue / PR:** [#107](https://github.com/lucasokwok/shaverly/issues/107), [PR #108](https://github.com/lucasokwok/shaverly/pull/108)

## Pedido

Começar o adapter Asaas.

## O que a IA propôs

Entregar primeiro o início e o abandono pelo checkout hospedado, com o split, deixando o *webhook* para depois. Aceitar somente chave de sandbox.

## O que a equipe decidiu ou rejeitou

Lucas autorizou começar o adapter.

## Erros ou limites da IA

A documentação lida divergia nos nomes dos campos de split; valeu o que o sandbox aceitou. Sem o *webhook*, uma assinatura pelo Asaas não fica ativa, e uma pendente com o checkout expirado não pode ser abandonada.

## Como foi verificado

Os testes novos falharam antes do código. `npm run check` passou com o banco local: 330 testes no backend e 104 no frontend. O adapter criou e cancelou um checkout no sandbox do Asaas; o pagamento não foi feito por ele. A migração foi aplicada só no banco local.

## Aula relacionada

Aula 6 — The Architecture of Change: o segundo adapter entrou sem mudar a regra da assinatura.
