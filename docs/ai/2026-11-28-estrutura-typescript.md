# Estrutura TypeScript, Docker e CI

- **Data:** 28/11/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#22](https://github.com/lucasokwok/shaverly/issues/22) · [PR #23](https://github.com/lucasokwok/shaverly/pull/23)

## Pedido

Criar o menor sistema funcionando de ponta a ponta, com banco no Docker e integração contínua.

## O que a IA propôs

Workspaces, esqueleto `/api/saude`, Drizzle, testes, regra de lint protegendo o núcleo, CI obrigatório e TypeScript 6.0, pois o `typescript-eslint` ainda não aceita o 7.

## O que a equipe decidiu ou rejeitou

Lucas aceitou o Drizzle, o CI obrigatório e permitir que o agente faça merge somente quando pedido.

## Erros ou limites da IA

- A primeira verificação manual usou `127.0.0.1` para o Vite, que escuta em `localhost`, e falhou.
- Um comando para encerrar processos atingiu o próprio terminal do agente; foi substituído por um script.
- Drizzle está configurado sem tabelas nem migrações.
- Nada foi publicado na Vercel.

## Como foi verificado

Testes escritos antes e vistos falhar; depois `npm run check` passou. Script manual: API em desenvolvimento respondeu 200, 503 com o banco parado e 200 na volta; a tela mostrou "Sistema no ar."; o servidor compilado respondeu 200. O resultado do CI está no PR.

## Aula relacionada

*Designing for Evolution*, página 13 (princípios como restrições executáveis); *The Architecture of Feedback*, páginas 5 e 6.
