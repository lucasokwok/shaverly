# Banco e responsabilidades das tabelas

- **Data:** 04/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#75](https://github.com/lucasokwok/shaverly/issues/75), [PR #76](https://github.com/lucasokwok/shaverly/pull/76)

## Pedido

Corrigir inconsistências no banco, separar as responsabilidades do serviço de login e do sistema e evitar redundâncias.

## O que a IA propôs

Um primeiro PR com índice nas reservas por cadastro, restrição em `cancelado_por`, comentários no esquema e a tabela de responsabilidades; um segundo, retirando a consulta de e-mail antes do cadastro. Usou a skill `postgresql-table-design`, de terceiros (wshobson/agents), instalada na pasta pessoal de Lucas.

## O que a equipe decidiu ou rejeitou

- Aprovou os dois PRs e deixou a renomeação das tabelas para depois deles.
- Achou confusos os nomes propostos pela IA (`contas_de_acesso` e `clientes`), já que quem faz login pode ser da equipe.
- Perguntou qual chave facilitaria trocar o serviço de login; o `id` próprio foi mantido.

## Erros ou limites da IA

- **Rodou testes contra o banco de produção.** O `.env` tinha duas linhas `DATABASE_URL`, e a IA não conferiu qual valia. O teste gravou uma barbearia fictícia e um agendamento inválido no Neon, e provavelmente aplicou migrações que faltavam. Com autorização de Lucas, as linhas de teste foram apagadas em uma transação, e o `.env` passou a apontar só para o banco local.
- Propôs retirar a unicidade do e-mail em `contas_de_clientes` e depois voltou atrás, ao considerar a troca do serviço de login.

## Como foi verificado

O teste da restrição falhou antes da mudança no esquema. Depois, `npm run check` no banco local: tipos, lint, 339 testes e build. A migração `0011` foi aplicada no banco local com 11.887 agendamentos de teste anteriores; **não foi aplicada no Neon**.

## Aula relacionada

*Secure Systems Architecture*: o banco garante a regra, e o ambiente de produção precisa estar separado do de teste.
