# Teste do Neon Auth

- **Data:** 30/11/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#40](https://github.com/lucasokwok/shaverly/issues/40) · [PR #42](https://github.com/lucasokwok/shaverly/pull/42)

## Pedido

Testar se o Neon Auth atende ao login da equipe antes de implementá-lo.

## O que a IA propôs

Scripts descartáveis para a API, o token em um Fastify e a sessão no navegador. Diante da falha no Firefox, propôs e testou um repasse pelo nosso endereço e recomendou mantê-lo ([resultados](../architecture/login.md)).

## O que a equipe decidiu ou rejeitou

Lucas criou o projeto no Neon e **aceitou** a recomendação ([ADR 0007](../adr/0007-neon-auth-com-repasse.md)). A escolha de fazer o repasse no Fastify foi proposta pela IA ao escrever o ADR.

## Erros ou limites da IA

- A recomendação inicial de um serviço sem Neon foi anterior a qualquer teste.
- As opções de bloqueio usadas no Chromium não mostraram efeito verificável.
- A conta fictícia criada continua no projeto de desenvolvimento.

## Como foi verificado

Scripts executados contra o serviço real, com os resultados e o que não foi testado em [`login.md`](../architecture/login.md). Nenhum código do sistema foi alterado.

## Aula relacionada

*Secure Systems Architecture* (autenticação e autorização).
