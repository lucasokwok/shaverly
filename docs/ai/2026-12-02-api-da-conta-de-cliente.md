# API da conta de cliente

- **Data:** 02/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#56](https://github.com/lucasokwok/shaverly/issues/56) · [PR #60](https://github.com/lucasokwok/shaverly/pull/60)

## Pedido

Seguir com o código da conta de cliente, depois do planejamento da RD-019.

## O que a IA propôs

Uma tabela própria para a conta de cliente, com chave própria e e-mail e telefone únicos; a rota `POST /api/clientes`, que grava nome e telefone de uma conta recém-criada no serviço de login; e `GET /api/sessao` respondendo também o perfil `cliente`. O login passou a ser exigido em dois níveis: `exigirLogin` (qualquer conta) e `exigirAcesso` (equipe liberada). Testes escritos antes do código.

## O que a equipe decidiu ou rejeitou

- **Decidiu** dividir a conta de cliente em PRs menores; a IA dividiu de novo ao estimar mais de 500 linhas, separando a API das telas.
- **Decidiu** tirar o *snapshot* das migrações da contagem de tamanho ([issue #58](https://github.com/lucasokwok/shaverly/issues/58)).
- **Aceitou** a resposta genérica para e-mail ou telefone repetidos e a mudança na RF-067 (registradas na RD-019).

## Escolhas feitas pela IA e confirmadas por João antes do PR

- O e-mail vem do token do serviço de login, não do formulário, para que ninguém se ligue ao cadastro de outra pessoa digitando o e-mail dela (RF-075). A documentação do Neon mostra o e-mail no token; isso não foi conferido no Neon de verdade.
- Conta da equipe não cria conta de cliente (`conta-da-equipe`), conferido antes do e-mail.
- A ação `consultar-sessao` saiu das permissões da equipe, porque a sessão passou a ser respondida para qualquer conta logada.

## Erros ou limites da IA

- A primeira versão conferia o e-mail antes de saber se a conta era da equipe; um teste mostrou a ordem errada.
- A estimativa inicial (cerca de 400 linhas para a conta inteira) estava baixa; só a API deu 307.
- Não foi testado com o Neon Auth real: o ambiente local não tem `NEON_AUTH_URL`. A confirmação fica para o PR das telas, no endereço publicado.

## Como foi verificado

TDD: o teste do núcleo e 6 dos 7 testes de integração falharam antes do código. Depois: tipos, lint, build e testes locais verdes (backend 230/230 com `--maxWorkers=2`, frontend 54/54).

## Aula relacionada

*Architectural Feedback* (TDD e testes de integração com banco real); *Secure Systems Architecture* (autenticação × autorização, o dado sensível vindo de fonte confiável e menor privilégio); *Functional Core / Imperative Shell* (a regra dos dados do cliente é pura).
