---
name: shaverly-fluxo
description: "Fluxo obrigatório de trabalho no repositório Shaverly. Use antes de iniciar qualquer tarefa que altere o repositório: funcionalidade, correção, refatoração, documentação, abertura de PR ou conclusão de uma prioridade."
---

# Fluxo de uma tarefa

As regras permanentes estão em `AGENTS.md`. Aqui está o passo a passo.

## 1. Entender

- Se a issue já existir, leia-a (`gh issue view <n>`). Se não, crie-a assim que a mudança for planejada com a pessoa e execute em seguida.
- Escolha o trabalho pela ordem de `docs/prioridades.md`.
- Crie issues somente para o que será feito agora. Não antecipe trabalho futuro nem use marcos.
- Marque o tipo com uma label e use o modelo correspondente em `.github/ISSUE_TEMPLATE/`:

| Trabalho | Label | Modelo | Commit e branch |
|---|---|---|---|
| Comportamento novo | `enhancement` | feature | `feat` |
| Defeito | `bug` | bug | `fix` |
| Documentação | `documentation` | tarefa técnica | `docs` |
| Refatoração | `refactor` | tarefa técnica | `refactor` |
| Manutenção, configuração, CI | `chore` | tarefa técnica | `chore` |
| Investigação com tempo limitado | `spike` | tarefa técnica | conforme o que for entregue |

- Leia `CONTEXT.md` e as RDs e ADRs relacionadas.
- Se faltar alguma regra de negócio, faça `/grill-me` com a pessoa. Registre a decisão em `docs/requirements.md` (nova RD) e os termos novos no `CONTEXT.md`.
- Escreva na issue os critérios de aceitação em **Dado / Quando / Então**.

## 2. Preparar

- Atualize a `main` e crie uma branch curta: `<tipo>/<numero-da-issue>-<assunto>`.
- Fatie na vertical: cada PR entrega um comportamento observável. Se ficar grande, divida a issue.

### Tamanho do PR

Conte as linhas adicionadas mais as removidas (`git diff --stat main...HEAD`), sem os arquivos gerados: o `package-lock.json` e o *snapshot* das migrações (`src/backend/migracoes/meta/`). O SQL da migração conta. Se o PR só fica abaixo do limite por essa exclusão, diga no campo "Tamanho" que, contando o snapshot, estaria no vermelho, e que ele é gerado pelo `drizzle-kit`, não código escrito.

| Linhas | Alerta | O que fazer |
|---|---|---|
| Até 300 | Verde | Siga normalmente. |
| 301 a 500 | Amarelo | Tente dividir. Se não der, explique no PR por que não dividiu. |
| Acima de 500 | Vermelho | Não abra o PR. Divida a issue em fatias menores, cada uma com um comportamento observável. |

Estime o tamanho ao planejar e confira de novo antes de abrir o PR.

## 3. Implementar com TDD

1. Escreva um teste de comportamento e veja-o falhar.
2. Implemente o mínimo para passar.
3. Refatore com os testes verdes.

- Regras no núcleo puro, testadas sem mocks. Se um teste de regra exigir mock, revise o desenho.
- Banco, HTTP e gateways na casca, com testes de integração.
- Todo adapter de pagamento passa pelos mesmos testes de contrato.
- Commits pequenos e coerentes, que expliquem o que mudou e por quê.

## 4. Verificar

- Rode as verificações listadas em `AGENTS.md` e mostre a saída.
- Antes de cada commit, confira em `git status` e `git diff --stat` que só aparecem os arquivos da tarefa e que as linhas alteradas são as que você escreveu. Arquivo a mais ou formatação em massa: pare e avise a pessoa (regra 11 do `AGENTS.md`).
- Confira autorização por barbearia, validação de entrada e ausência de segredos.
- Informe claramente o que não foi testado.

## 5. Registrar

- Mudança relevante: crie `docs/ai/AAAA-MM-DD-assunto.md` a partir de `docs/ai/modelo.md` e adicione a linha no índice. Registre o que a pessoa decidiu ou rejeitou e os erros da IA.
- Decisão de arquitetura: ADR em `docs/adr/`.
- Algo que valha mostrar na apresentação: acrescente a evidência no arquivo correspondente de `docs/apresentacao/`.

Registre somente o que aconteceu. Se não souber o que a pessoa decidiu, pergunte.

## 6. Entregar

- Confira se há PR do outro integrante esperando a revisão da pessoa: `gh pr list --search "review-requested:@me"`. Se houver, avise antes de abrir o novo PR (número, assunto, tamanho e desde quando espera) e pergunte se ela quer revisar primeiro. É um aviso, não um bloqueio: terminar antes de começar (aula 3).
- Confira o tamanho do PR (passo 2) e informe-o no modelo.
- Abra o PR com o modelo do repositório e `Closes #<n>`, pedindo a revisão do outro integrante: `gh pr create --reviewer <login>` (João: `jpcoutoandrade`; Lucas: `lucasokwok`).
- Preencha o link do PR no registro de IA.
- Avise que o PR está pronto. A revisão do outro integrante é opcional e não bloqueia o merge, que é decisão de uma pessoa, sem squash. Só execute o merge se ela pedir.
- Se houver revisão, responda com novos commits, sem reescrever o histórico já publicado.

## Ao concluir uma prioridade

Ao entregar uma tarefa, marque-a em `docs/prioridades.md`. Quando uma prioridade terminar, ou for cortada:

1. Registre o que foi cortado ou movido, com o motivo.
2. Escreva uma retrospectiva curta: o que funcionou, o que atrapalhou, o que muda.
3. Atualize `docs/apresentacao/` com links para PRs, testes e demonstrações.
