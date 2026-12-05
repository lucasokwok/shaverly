# Protótipo interativo da equipe

- **Data:** 05/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#149](https://github.com/lucasokwok/shaverly/issues/149), [PR #191](https://github.com/lucasokwok/shaverly/pull/191)

## Pedido

João perguntou por que não havia tela de agendamento: o formulário ficava aberto e parado dentro da Agenda. Depois pediu que o protótipo fosse interativo, "para fazer os clicks".

## O que a IA propôs

Quatro perguntas por `/grill-me` (Q22 a Q25): o que responde ao clique, como o Entrar escolhe o perfil, quanto duram os dados e se isso vem antes da aplicação no app. Um script (`interacao.js`) com os dados fictícios na memória desenha as agendas do dono, da subconta e do barbeiro a partir da mesma lista, de modo que uma conclusão feita pelo barbeiro aparece na agenda do dono. O novo agendamento segue o `NovoAgendamento.tsx` da `main`: horários livres do profissional, saldo do plano, pergunta do dependente e as mensagens de `api.ts`.

## O que a equipe decidiu ou rejeitou

João aceitou as quatro recomendações (decisões 22 a 25 de [`docs/design/sistema.md`](../design/sistema.md)): tudo o que aparece na demo responde ao clique, o login usa quatro e-mails fictícios mostrados só no mostruário, os dados somem ao recarregar, e são dois PRs (equipe e cliente), sem atrasar a aplicação no app em 06/12.

Ao testar, João pediu o calendário no dia do novo agendamento (decisão 26) e apontou que a subconta não tinha histórico próprio: o link levava ao histórico do dono, com o menu do dono. A subconta ganhou a tela dela.

## Erros ou limites da IA

- Na fatia 4, quatro links do mostruário ficaram colados no menu da tela Agendar do cliente; o menu mostrava itens que sumiam nas outras telas. João notou; os links saíram.

- A primeira versão pôs no histórico o subtítulo "Consulte um telefone, como (11) 97654-3210.", que o app não tem; a IA trocou por uma consulta feita ao abrir a página.
- O histórico não se atualizava ao voltar à tela, e só o teste de cliques mostrou isso; agora a consulta se refaz ao abrir a tela.
- No próprio teste, dois cenários estavam errados (um horário que já estava ocupado e a leitura de um aviso escondido) e foram corrigidos antes de valer como verificação.
- O app tem duas etapas no balcão (buscar o cliente e depois os detalhes); o protótipo mantém a etapa única decidida na fatia 1.

## Como foi verificado

Teste de cliques num Chrome controlado por script, com 43 verificações: login dos quatro perfis e o erro, formulário fechado, validações com as mensagens do app, horários ocupados fora da lista, pergunta do dependente, "Agendamento salvo." e "Agendamento salvo pelo plano.", ordem da lista, concluir, falta, cancelar com confirmação e desfazer nas três agendas, dia sem agendamentos, histórico com o agendamento novo e sem cadastro, plano sem serviço e plano criado, histórico da subconta, calendário e o limite de 7 dias, menu do Agendar, sem erros de JavaScript. O teste das abas do mostruário segue passando. Nenhum arquivo de `src/` mudou.

## Aula relacionada

Aula 2: protótipo como forma barata de obter feedback antes de construir.

## Atualização antes do PR (Lucas, 05/12/2026)

Lucas pediu ao Claude Code para aproveitar esta branch e abrir o PR. O agente juntou a `main`, resolveu o único conflito (índice de `docs/ai/`, mantendo as duas listas), rodou `npm run check` com o banco local e repetiu os critérios de aceitação num Chromium controlado por script: 64 verificações, mais a mudança de situação feita no barbeiro vista no dono e na subconta, todas sem falha. O script ficou fora do repositório.
