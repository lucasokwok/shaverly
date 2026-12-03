# Tamanho dos PRs e pedido de revisão

- **Data:** 02/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#54](https://github.com/lucasokwok/shaverly/issues/54) · [PR #55](https://github.com/lucasokwok/shaverly/pull/55)

## Pedido

Depois de a IA comparar o projeto com as aulas e apontar PRs muito grandes, João perguntou como limitar o tamanho dos PRs dos dois integrantes, não só os dele.

## O que a IA propôs

Uma meta de cerca de 300 linhas por PR, escrita na skill `shaverly-fluxo`, que os agentes dos dois integrantes leem antes de qualquer tarefa. Desaconselhou uma checagem no CI na semana da entrega, pelo atrito com casos legítimos.

## O que a equipe decidiu ou rejeitou

- **Decidiu** dois níveis: 300 linhas como alerta amarelo e 500 como limite máximo (alerta vermelho), claros para os agentes dos dois integrantes.
- **Pediu** que todo PR aberto pela IA solicite a revisão do Lucas. A regra ficou simétrica na skill: quem abre o PR pede a revisão do outro integrante.
- **Pediu** que, antes de abrir um PR, o agente confira se há PR do outro integrante esperando a revisão da pessoa. Entre duas leituras apresentadas pela IA com exemplos (PRs do outro à espera da sua revisão, ou os seus PRs ainda sem revisão), escolheu a primeira.
- As regras mudam o processo da dupla e vão como proposta: Lucas as avalia na revisão deste PR.

- **Excluiu** da contagem, ainda em 02/12, o *snapshot* gerado das migrações (cerca de 780 linhas por migração), depois de a IA notar que a primeira tabela da conta de cliente deixaria o PR no vermelho; pediu que o PR registre quando só fica abaixo do limite por essa exclusão ([issue #58](https://github.com/lucasokwok/shaverly/issues/58)).

## Escolhas feitas pela IA e confirmadas por João antes do PR

- A contagem soma linhas adicionadas e removidas, sem o `package-lock.json`.
- No amarelo, o autor tenta dividir e, se não der, justifica no PR. No vermelho, o agente não abre o PR e divide a issue.
- Sem checagem automática no CI por enquanto.
- A revisão pendente gera um aviso, não um bloqueio, para não travar a dupla na semana da entrega.
- A regra de revisão é simétrica (vale também para os PRs do Lucas pedirem a revisão do João).
- A regra fica resumida no item 1 do `AGENTS.md`, detalhada na skill, e o modelo de PR ganhou o campo "Tamanho".

## Erros ou limites da IA

A primeira resposta da IA tratava só dos PRs do João; foi a pergunta dele que levou a regra para o fluxo comum.

## Como foi verificado

Revisão do texto. É uma regra de processo: o efeito aparece nos próximos PRs.

## Aula relacionada

*Beyond the Code Factory* (física dos pequenos lotes); *High Performance Git* (PRs pequenos e revisáveis); *The Architecture of Feedback* (raio de impacto).
