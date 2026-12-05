# Cancelamento da assinatura ativa

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#139](https://github.com/lucasokwok/shaverly/issues/139), PRs [#140](https://github.com/lucasokwok/shaverly/pull/140) (adapters), [#141](https://github.com/lucasokwok/shaverly/pull/141) (regras), [#142](https://github.com/lucasokwok/shaverly/pull/142) (API) e [#143](https://github.com/lucasokwok/shaverly/pull/143) (telas)

## Pedido

Seguir as prioridades: o cliente cancelar a assinatura (RF-087).

## O que a IA propôs

Cancelar na hora os agendamentos pelo plano depois do ciclo pago, sem desfazer; manter o saldo e impedir outra assinatura até o fim do ciclo; permitir o cancelamento em atraso; somente o cliente cancela.

## O que a equipe decidiu ou rejeitou

Lucas aceitou as seis propostas.

## Erros ou limites da IA

O encerramento no Asaas foi testado com a rede substituída. No sandbox houve somente consultas: nenhuma assinatura foi excluída. Se o Asaas excluir a assinatura e a gravação falhar em seguida, repetir o cancelamento pode não achá-la; o caso não foi tratado.

## Como foi verificado

Antes da implementação do adapter, 4 testes novos falharam; antes das regras e da API, 15. Um teste antigo, que esperava a assinatura cancelada sem uso nenhum, foi ajustado, pois a RF-087 mantém o saldo até o fim do ciclo. `npm run check` passou com o banco local: 416 testes no backend. A entrega foi dividida em PRs: adapters, regras das cotas com a migração, API e telas. Nas telas, 3 testes novos falharam antes da implementação; depois, 128 testes no frontend. No navegador sem janela, com banco separado, login falso e gateway falso locais, a confirmação listou o agendamento do ciclo seguinte, o cancelamento o derrubou, a assinatura apareceu como "Cancelada · saldo até" a data, e o aviso mudou conforme o dia escolhido.

## Aula relacionada

Testes: os dois adapters passam pelo mesmo contrato, agora com o encerramento.
