# Cancelamento da assinatura ativa

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#139](https://github.com/lucasokwok/shaverly/issues/139)

## Pedido

Seguir as prioridades: o cliente cancelar a assinatura (RF-087).

## O que a IA propôs

Cancelar na hora os agendamentos pelo plano depois do ciclo pago, sem desfazer; manter o saldo e impedir outra assinatura até o fim do ciclo; permitir o cancelamento em atraso; somente o cliente cancela.

## O que a equipe decidiu ou rejeitou

Lucas aceitou as seis propostas.

## Erros ou limites da IA

O encerramento no Asaas foi testado com a rede substituída. No sandbox houve somente consultas: nenhuma assinatura foi excluída.

## Como foi verificado

Antes da implementação do adapter, 4 testes novos falharam.

## Aula relacionada

Testes: os dois adapters passam pelo mesmo contrato, agora com o encerramento.
