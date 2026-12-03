# Auditoria de dependências

- **Data:** 02/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#52](https://github.com/lucasokwok/shaverly/issues/52) · [PR #53](https://github.com/lucasokwok/shaverly/pull/53)

## Pedido

Comparar o projeto com o conteúdo das aulas e alinhar o que faltava. Este é o primeiro de quatro PRs pequenos.

## O que a IA propôs

Depois de ler os slides das 13 aulas e o repositório, a IA apontou que nada conferia vulnerabilidades das dependências, um dos pontos da aula 12. Propôs um passo `npm audit` no CI, só para dependências de produção e a partir da severidade alta, e o Dependabot semanal para npm e para as ações do GitHub, com limite de PRs abertos.

## O que a equipe decidiu ou rejeitou

- **Decidiu** fazer os ajustes em PRs pequenos, com João como autor, começando por este.
- **Rejeitou** o Dependabot: na semana da entrega, ele abriria PRs de atualização que alguém teria de revisar, e o prazo não comporta esse trabalho. Fica como próximo passo depois da apresentação.

## Escolhas feitas pela IA e confirmadas por João antes do PR

- Conferir só as dependências de produção (`--omit=dev`), deixando fora as 4 vulnerabilidades moderadas do `drizzle-kit`, que só existem no desenvolvimento.
- Falhar a partir da severidade alta (`--audit-level=high`).

## Erros ou limites da IA

- A IA propôs o Dependabot sem considerar o trabalho de revisão que ele geraria na semana da entrega.
- O caso em que o CI falha por uma vulnerabilidade alta não foi reproduzido; só foi verificado que o comando passa com as dependências atuais.
- Na verificação local, o primeiro teste de `agendamentos.test.ts` estourou o tempo; rodado sozinho, o arquivo passou (60/60). É lentidão da máquina, e a mudança não toca em código.

## Como foi verificado

`npm audit --omit=dev --audit-level=high` sem vulnerabilidades; tipos, lint, testes e build locais; CI do PR.

## Aula relacionada

*Secure Systems Architecture* (cadeia de suprimentos e pipeline de segurança automatizado); *High Performance Git* (PRs pequenos).
