# Protótipo da área do cliente, parte 2

- **Data:** 05/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#137](https://github.com/lucasokwok/shaverly/issues/137), [PR #145](https://github.com/lucasokwok/shaverly/pull/145)

## Pedido

Seguir com a fatia 4 do protótipo: planos, assinatura e saldo do cliente.

## O que a IA propôs

Mostrar a assinatura nos quatro estados que o app tem (sem assinatura, pendente, ativa e em atraso), cada um numa tela, com o pagamento simulado no estado pendente e os botões de simular cobrança nos demais. Incluir o saldo também no novo agendamento do balcão, onde o app já o mostra. Trabalhar a partir da branch do PR #136 e abrir o PR só depois do merge dele.

## O que a equipe decidiu ou rejeitou

João pediu para seguir. Não houve decisão nova: valem as decisões 10, 14, 15 e 19 de [`docs/design/sistema.md`](../design/sistema.md).

## Erros ou limites da IA

Os estados aparecem lado a lado no mostruário, mas no app são momentos diferentes da mesma tela. A faixa do mostruário passou a ocupar duas linhas em 1280px. O link "Ir para o pagamento" do gateway real não entrou, pois o protótipo mostra o simulado.

## Como foi verificado

Capturas no Chrome sem janela, em 1280px e 600px, das quatro telas e do novo agendamento do balcão. Textos conferidos com `PlanosDaBarbearia.tsx`, `SaldoDoPlano.tsx`, `ListaDePlanos.tsx`, `NovoAgendamento.tsx` e `textos.ts` da `main`. Nenhum arquivo de `src/` mudou.

## Aula relacionada

Aula 2: software como produto, com a assinatura vista pelo cliente em cada situação antes de aplicar o visual.
