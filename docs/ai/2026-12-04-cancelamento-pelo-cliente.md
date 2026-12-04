# Área do cliente: cancelamento pelo cliente

- **Data:** 04/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#72](https://github.com/lucasokwok/shaverly/issues/72) / [PR #74](https://github.com/lucasokwok/shaverly/pull/74)

## Pedido

Segunda parte da área do cliente: o cliente cancela o próprio agendamento, e a agenda mostra quem cancelou.

## O que a equipe decidiu ou rejeitou

- Decisões na [#72](https://github.com/lucasokwok/shaverly/issues/72): cancelar só antes do início e sem desfazer; confirmação "Cancelar Corte com Rafael, terça-feira, 01/12, às 10:00? Depois de cancelado, só a barbearia pode desfazer.", com "Sim, cancelar" e "Não"; a agenda mostra "Cancelado pelo cliente"; se a barbearia desfaz e cancela de novo, o cancelamento passa a ser dela.
- João preferia situações com IDs numa tabela. Aceitou a recomendação da IA de uma coluna `cancelado_por` agora e a tabela como melhoria futura, com ADR.
- João pediu para empilhar este PR sobre o [#73](https://github.com/lucasokwok/shaverly/pull/73).

## Erros ou limites da IA

- No primeiro teste de integração, a IA pôs dois clientes no mesmo horário; o segundo agendamento era recusado e o teste falhava pelo motivo errado. O teste foi corrigido antes da implementação.
- A agenda passou a devolver o campo `canceladoPor`, e um teste que confere a agenda campo a campo precisou do campo novo.

## Como foi verificado

Os testes novos falharam antes da implementação: 3 de unidade, 2 de integração (a rota respondia 404), 3 da tela do cliente e 1 da agenda. Um quarto teste da tela ("não oferece cancelar o que já começou") já passava, porque o botão não existia; ele protege a regra daqui em diante. Depois: tipos e lint sem erro, build ok, backend 257/257 (`--maxWorkers=2`), frontend 81/81.

**Não testado:** a migração 0010 no Neon, que só será aplicada depois do merge.

## Aula relacionada

*Functional Core / Imperative Shell* (a regra do cancelamento é uma função pura que reaproveita a da barbearia); *Testing Strategies and TDD*; *Design para evolução* (a coluna simples agora, a tabela de situações registrada como decisão futura).
