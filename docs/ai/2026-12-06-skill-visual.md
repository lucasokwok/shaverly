# Skill com o padrão visual

- **Data:** 06/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#205](https://github.com/lucasokwok/shaverly/issues/205) / [#206](https://github.com/lucasokwok/shaverly/pull/206)

## Pedido

João pediu para instalar as skills de front indicadas pelo Lucas e aceitou sugestões de outras.

## O que a IA propôs

Uma skill própria, `shaverly-visual`, além de skills de terceiros. Ela reúne a ordem de precedência dos documentos de design, a tela do protótipo de cada perfil, as classes a reaproveitar e a conferência antes de entregar. Aponta para os documentos em vez de copiá-los, para não desatualizar.

## O que a equipe decidiu ou rejeitou

João aceitou a skill e que só ela fosse para o repositório. As de terceiros somam mais de 10 mil linhas e ficam instaladas na máquina de quem as usa.

## Erros ou limites da IA

- O instalador de skills trocou um atalho versionado por uma cópia e reordenou o `skills-lock.json`. A IA percebeu pelo `git status` e restaurou o padrão antes do commit.
- A skill ainda não foi usada numa tela do app. O primeiro uso será na fatia 6.

## Como foi verificado

Um script conferiu que os links da skill existem e que as classes citadas estão no CSS do protótipo. O Claude Code passou a listar a skill.

## Aula relacionada

Aula 8: o conhecimento do projeto escrito onde os agentes o leem.
