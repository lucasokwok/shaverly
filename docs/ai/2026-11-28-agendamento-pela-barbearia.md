# Agendamento pela barbearia

- **Data:** 28/11/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#24](https://github.com/lucasokwok/shaverly/issues/24) · [PR #25](https://github.com/lucasokwok/shaverly/pull/25)

## Pedido

Fazer um `/grill-me` sobre a primeira fatia, "a barbearia cria um agendamento", e depois implementá-la.

## O que a IA propôs

Perguntas em rodadas, cada uma com uma recomendação. Depois da confirmação: regras em funções puras, API, esquema com migração, tela e testes.

## O que a equipe decidiu ou rejeitou

- **Rejeitou** que qualquer profissional fizesse qualquer serviço: a barbearia vinculará os aptos e cadastrará os serviços.
- **Trouxe** a opção "sem preferência", com destaque mensal, aleatório ou menos atendimentos (RD-011).
- **Mudou** o telefone para opcional no agendamento pela barbearia e levantou o caso do dependente (RD-009).
- **Ajustou** a ordem da tela: telefone primeiro, depois a pergunta sobre dependente.
- **Separou** a escolha do destaque da opção de priorizá-lo.
- **Dispensou** a senha provisória proposta pela IA, pois nada será publicado sem login (RD-012).
- **Pediu** fuso configurável, em vez do fixo proposto.
- **Aceitou** as demais recomendações.

## Erros ou limites da IA

- Usou a sigla "RD" sem explicar, e foi preciso perguntar o que era.
- Propôs proteger uma versão publicada antes do login, premissa que a equipe não tinha.
- A [ADR 0005](../adr/0005-isolamento-por-barbearia.md), o limite de 120 caracteres para nomes e os textos da tela foram escolhidos pela IA, sem discussão.
- A tela não recebeu design visual.
- Conflito de horário não é verificado, como previsto no escopo.
- O `drizzle-kit`, dependência de desenvolvimento, trouxe 4 alertas moderados no `npm audit` (versão antiga do `esbuild`), não corrigidos porque a correção sugerida rebaixa o pacote.

## Como foi verificado

Testes do núcleo, da API e da tela escritos antes do código e vistos falhar, no primeiro ciclo de cada camada por o módulo ainda não existir. `npm run check` passou. Com o servidor de desenvolvimento, um script no Chromium sem interface criou agendamentos para titular, dependente e sem telefone e viu a recusa de horário passado. O resultado do CI está no PR.

## Aula relacionada

*Engineering Shared Understanding* (perguntas antes do código, critérios verificáveis e linguagem do domínio); *Secure Systems Architecture*, páginas 4 e 5 (autorização no backend).
