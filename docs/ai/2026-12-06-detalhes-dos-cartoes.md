# Visual no app: detalhes dos cartões

- **Data:** 06/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#224](https://github.com/lucasokwok/shaverly/issues/224), [PR #225](https://github.com/lucasokwok/shaverly/pull/225)

## Pedido

Antes de autorizar os próximos passos, João perguntou se a IA havia decidido algo sozinha.

## O que a IA propôs

Comparou o app com o protótipo e listou cinco escolhas próprias: três nos cartões, os textos do Financeiro e o que acontece com o digitado ao trocar de seção. Recomendou voltar duas delas ao protótipo.

## O que a equipe decidiu ou rejeitou

João manteve todas (decisão 36 de [`docs/design/sistema.md`](../design/sistema.md)) e perguntou se exigiam mudança em requisito ou código. Não exigem: o limite de 366 dias já estava na RD-025.

## Erros ou limites da IA

- A lista mostrada a João omitiu duas diferenças: a comissão numa faixa de uma linha e "pelo plano" sem destaque. Como ele não as avaliou, voltaram ao que está no protótipo.
- Os textos do Financeiro entraram na `main` antes de alguém da equipe responder sobre eles.

## Como foi verificado

Testes do frontend, tipos, lint e build. Três testes mudaram a forma de achar o texto, agora dividido em elementos; os dados conferidos são os mesmos.

## Aula relacionada

Aula 8: o que a IA assume precisa aparecer para a equipe decidir.
