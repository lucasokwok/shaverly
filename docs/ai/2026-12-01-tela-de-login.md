# Tela de login e perfis

- **Data:** 01/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#39](https://github.com/lucasokwok/shaverly/issues/39) · [PR #45](https://github.com/lucasokwok/shaverly/pull/45)

## Pedido

Fazer o merge do PR #44 e começar o segundo PR do login.

## O que a IA propôs

Implementou com testes primeiro a camada de sessão, a tela de login, o envio do token em todos os pedidos e as telas por perfil.

## O que a equipe decidiu ou rejeitou

As regras vêm da RD-018 e da divisão em dois PRs, decidida no [backend do login](2026-12-01-login-backend.md).

## Escolhas feitas pela IA e confirmadas por Lucas antes do PR

- A agenda mostra o telefone para todos os perfis. Antes, só indicava "sem telefone".
- Textos "Sua sessão expirou. Entre novamente.", "Não foi possível entrar. Tente de novo.", "Não foi possível sair. Tente de novo." e "Não foi possível conferir o seu acesso.".
- Se sair falhar, a pessoa continua conectada e é avisada.
- A sessão expirada é percebida no pedido seguinte, não com a tela parada.
- O token fica só na memória e é trocado um minuto antes de expirar.
- A tela não mostra o nome nem o perfil de quem entrou, e segue sem design visual.
- Chamadas feitas direto por `fetch`, sem a biblioteca de cliente do Neon.

## Erros ou limites da IA

- O PR do backend não percebeu que a agenda não mostrava o telefone, exigido para o barbeiro (RF-065). O backend o enviava, e a falta apareceu ao escrever o teste da tela.
- O teste no navegador usou um script descartável: não há teste de ponta a ponta versionado.

## Como foi verificado

`npm run check` local: 218 testes no backend, 54 no frontend, tipos, lint e build. No navegador, Chromium e Firefox com cookies de terceiros bloqueados, contra o Neon Auth de desenvolvimento ([resultados](../architecture/login.md)). **Não verificados:** Safari, hospedagem e a tela depois de 15 minutos aberta.

## Aula relacionada

*Secure Systems Architecture* (a tela esconde, o backend decide); *Architectural Feedback* (testes de comportamento).
