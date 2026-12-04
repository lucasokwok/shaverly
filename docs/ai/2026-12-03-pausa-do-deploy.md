# Pausa do deploy automático da main

- **Data:** 03/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#67](https://github.com/lucasokwok/shaverly/issues/67) · [PR #68](https://github.com/lucasokwok/shaverly/pull/68)

## Pedido

Lucas quis evitar um deploy a cada push na `main` durante o desenvolvimento e retomar os deploys só com uma versão próxima da final.

## O que a IA propôs

Duas opções: `git.deploymentEnabled` no `vercel.json` ou "Ignored Build Step" no painel da Vercel. Recomendou a primeira, por passar por PR e ser reversível, e lembrou que o deploy manual (`npx vercel --prod`) continua possível.

## O que a equipe decidiu ou rejeitou

Lucas aprovou a opção do `vercel.json`, desligando só a `main` (os previews dos PRs continuam).

## Erros ou limites da IA

Nenhum até aqui.

## Como verificado

O JSON do `vercel.json` foi validado. O efeito na Vercel só se confirma depois do merge, com um push na `main` sem deploy novo. Isso ainda não foi testado.

## Aula relacionada

Nenhuma.
