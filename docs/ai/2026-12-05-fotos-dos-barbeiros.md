# Fotos dos barbeiros

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [issue #185](https://github.com/lucasokwok/shaverly/issues/185) / [PR #186](https://github.com/lucasokwok/shaverly/pull/186) e [PR #189](https://github.com/lucasokwok/shaverly/pull/189) e [PR #190](https://github.com/lucasokwok/shaverly/pull/190)

## Pedido

Entregar no mesmo dia as fotos dos barbeiros da RD-026, antes da trava de funcionalidades.

## O que a IA propôs

Três fatias (banco e API, tela do dono, escolha pela foto) e quatro perguntas antes do código: onde reduzir e quais limites, o recorte, entre quem o nome se repete e a confirmação ao remover.

## O que a equipe decidiu ou rejeitou

Redução no navegador a 256×256, com arquivo de até 5 MB, sem a redução no servidor; recorte automático pelo centro, sem ajuste pelo dono; nome repetido considerando toda a barbearia; remover sem confirmação.

A IA escolheu sozinha: o limite de 100 mil bytes para a foto já reduzida e a coluna de texto na tabela `profissionais`. Na terceira fatia, a lista de seleção de profissional virou opções com foto, o catálogo passou a levar a equipe uma vez só, sem repetir a foto em cada serviço, e gravar o destaque passou a atualizar a escolha do balcão.

## Erros ou limites da IA

O servidor não decodifica a imagem: confere o formato declarado, os primeiros bytes e o tamanho, não as dimensões.

## Como foi verificado

Na terceira fatia, `npm run check` passou com o banco local: 561 testes no backend e 175 no frontend. Uma execução anterior teve o estouro de tempo do teste da fronteira do núcleo, que passou sozinho e na execução seguinte. No navegador, com banco e login locais: o balcão e o autoagendamento mostraram foto, inicial, estrela e o nome completo do repetido, e o cliente agendou com o profissional escolhido pela foto.

Testes da regra e das rotas escritos antes do código e vistos falhar.

Na segunda fatia, os testes da tela também falharam antes do código, e `npm run check` passou com o banco local: 557 testes no backend e 170 no frontend. No navegador, com banco e login locais, uma imagem de teste de 900×600 foi enviada, virou um JPEG de 256×256 só com o meio, e foi removida.

## Aula relacionada

Secure Systems Architecture: validação da entrada e autorização por barbearia no backend.
