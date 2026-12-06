# Favorita ao entrar no protótipo

- **Data:** 06/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#217](https://github.com/lucasokwok/shaverly/issues/217)

## Pedido

João pediu que o cliente caia direto na barbearia favorita ao entrar e só veja as outras se clicar.

## O que a IA propôs

A regra já existia (RF-054) e funcionava no app. No protótipo, a aba Cliente e as contas recém-criadas abriam a lista. Agora todos os caminhos seguem a regra, e cada conta tem a própria favorita.

## O que a equipe decidiu ou rejeitou

João confirmou a favorita como entrada padrão. Sem favorita, continua valendo a lista, como na RF-054.

## Erros ou limites da IA

A falha da conta nova foi criada pela IA na [correção do cadastro](2026-12-06-criar-conta-sem-repetir.md), do mesmo dia. A conta nova ainda mostra os agendamentos fictícios da Carla.

## Como foi verificado

Testes de cliques num Chrome controlado por script. Nenhum arquivo de `src/` mudou.

## Aula relacionada

Aula 2: o uso real mostrou um caminho que os testes não percorriam.
