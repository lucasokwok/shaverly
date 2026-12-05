# Protótipo da área do cliente, parte 1

- **Data:** 05/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#135](https://github.com/lucasokwok/shaverly/issues/135), [PR #136](https://github.com/lucasokwok/shaverly/pull/136)

## Pedido

Seguir com a próxima fatia do protótipo, decidindo antes o que faltava.

## O que a IA propôs

Dividir a área do cliente em duas partes, por causa do saldo das cotas que o Lucas acabava de entregar. Levou cinco perguntas com recomendação: o botão do novo plano, a escala de fontes, as cores dos avisos do plano, a marca da favorita sem texto novo e aplicar o visual no app em 06/12. Para não repetir o PR empilhado do #131, propôs abrir o PR desta fatia só depois do merge do #132.

## O que a equipe decidiu ou rejeitou

João aceitou as cinco recomendações (decisões 17 a 21 em [`docs/design/sistema.md`](../design/sistema.md)).

## Erros ou limites da IA

A decisão 6 citava "Trocar barbearia", mas o app usa "Voltar às barbearias", e o botão da favorita fica dentro da barbearia escolhida; o protótipo segue o app e a decisão foi corrigida. A IA pôs a confirmação do agendamento junto do formulário, o que o app não faz, e a retirou. A primeira captura mostrou dois itens marcados no menu, pois Planos aponta provisoriamente para Agendar até a parte 2; foi corrigido.

## Como foi verificado

Capturas no Chrome sem janela, em 1280px e 600px, das telas de escolha da barbearia, agendar e meus agendamentos. Textos conferidos com `Autoagendamento.tsx`, `MeusAgendamentos.tsx`, `AvisoDoPlano.tsx` e `textos.ts` da `main`. Nenhum arquivo de `src/` mudou.

## Aula relacionada

Aula 8: decisões registradas antes da construção, com `/grill-me`. Aula 3: fatias pequenas, uma por PR.
