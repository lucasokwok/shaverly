# Renomeia os cadastros para fichas de clientes

- **Data:** 04/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#81](https://github.com/lucasokwok/shaverly/issues/81), [PR #82](https://github.com/lucasokwok/shaverly/pull/82)

## Pedido

Concluir a renomeação das tabelas e fazer o merge.

## O que a IA propôs

`fichas_de_clientes` e `agendamentos.ficha_id`; no glossário, "Ficha de cliente" e "Conta de cliente". Nomes de funções, rotas da API, textos de tela e requisitos mantêm "cadastro".

## O que a equipe decidiu ou rejeitou

- Lucas aceitou os nomes e pediu o merge sem esperar revisão.

## Erros ou limites da IA

- A migração gerada pelo `drizzle-kit` falhou no banco local, por apagar uma restrição antes da chave que dependia dela; a transação foi desfeita, e o SQL foi reescrito à mão só com `RENAME`.
- A renomeação é parcial no código: funções como `nomeDoCadastro` ainda usam o termo antigo.

## Como foi verificado

A migração `0013` só renomeia. `npm run check` no banco local com linhas existentes, e o `drizzle-kit` não encontrou diferença entre o esquema e o snapshot. **Não aplicada no Neon.**

## Aula relacionada

*Engineering Shared Understanding*: linguagem ubíqua.
