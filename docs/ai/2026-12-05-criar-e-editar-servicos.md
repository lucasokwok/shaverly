# Criar e editar serviços

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#160](https://github.com/lucasokwok/shaverly/issues/160), PRs [#161](https://github.com/lucasokwok/shaverly/pull/161) (API) e [#162](https://github.com/lucasokwok/shaverly/pull/162) (tela)

## Pedido

Conferir se o planejamento de criar e editar serviços estava fechado e, estando, implementar.

## O que a IA propôs

Fechar antes quatro pontos: comparação do nome repetido, efeito de renomear no histórico, o que o formulário de criação pede e um só "Salvar" para a edição.

## O que a equipe decidiu ou rejeitou

Lucas aceitou as quatro recomendações.

## Erros ou limites da IA

A lista de planos do dono só mostra o novo nome de um serviço depois de recarregar a página. Um teste de arquitetura passou do tempo limite numa execução, com a máquina carregada, e passou nas seguintes. A entrega foi dividida em dois PRs, o da API e o da tela.

## Como foi verificado

Antes da implementação, falharam 18 testes do backend e 4 de tela. `npm run check` passou com o banco local: 471 testes no backend e 147 no frontend. No navegador sem janela, com banco e login locais: o nome repetido foi recusado; o serviço novo apareceu sem barbeiro e fora do balcão, e entrou nele depois de marcado um barbeiro; um serviço existente teve nome e preço alterados.

## Aula relacionada

Requisitos: perguntar de novo antes do código, mesmo com a regra escrita, achou casos não cobertos.
