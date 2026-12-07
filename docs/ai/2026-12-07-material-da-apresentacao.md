# Material e pontos principais da apresentação

- **Data:** 07/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#272](https://github.com/lucasokwok/shaverly/issues/272), [PR #273](https://github.com/lucasokwok/shaverly/pull/273)

## Pedido

Atualizar os arquivos de `docs/apresentacao/` com o que foi entregue até 06/12 e montar um documento com os pontos principais para o Lucas fazer os slides, sem gerar os slides.

## O que a IA propôs

Um roteiro por blocos, o que cada ponto prova e a evidência no repositório. Também propôs separar o que o repositório confirma do que é relato do Lucas, e deixar quatro telas para capturar depois.

## O que a equipe decidiu ou rejeitou

Lucas pediu para começar pelo problema e pela dor que o produto resolve, sem citar números de ADR, RD, PR ou issue nos slides. Descreveu o histórico das skills, o planejamento por YAGNI e a razão do limite de tamanho do PR. Reduziu os prints de dez para quatro, escolheu a Navalha de Ouro como barbearia da apresentação e mandou apenas anotá-los, sem gerá-los. Também mandou não gerar slides nem publicar o site por enquanto.

## Erros ou limites da IA

- Escreveu "fatia vertical" para os PRs, quando o corte dentro das features foi por camada; Lucas perguntou e o texto foi corrigido.
- Disse que cada prioridade só começava com a anterior entregue, o que contraria `docs/prioridades.md`.
- Entendeu a dor do Lucas como "o app não controla as cotas"; ele corrigiu: o app controla, mas mostra o valor de avulso antes de confirmar e não informa o saldo.
- Incluiu na abertura frases que não vieram do Lucas; foram removidas.
- Não achou no repositório prova de `to-tickets`, de revisão nem de medição de tokens, então a história do fluxo do Matt Pocock ficou marcada como relato. A razão do limite de PR contada pelo Lucas também não está na issue #54, que foi aberta pelo João.

## Como foi verificado

Só documentação, sem testes executados. Os nomes de arquivos e os números de PR foram conferidos contra a `main` e contra `gh pr list --state merged`. O site publicado foi comparado com a `main` e estava anterior aos merges #269 e #270. Os prints não foram gerados.

## Aula relacionada

Requisitos e domínio na era da IA: decisão registrada com a pessoa, e o que não tem evidência é dito como relato.
