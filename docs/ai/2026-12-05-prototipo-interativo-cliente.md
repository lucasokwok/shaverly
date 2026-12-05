# Protótipo interativo do cliente

- **Data:** 05/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#155](https://github.com/lucasokwok/shaverly/issues/155), [PR #192](https://github.com/lucasokwok/shaverly/pull/192)

## Pedido

Ao testar o protótipo, João apontou que quase nada respondia na área do cliente: não dava para agendar nem marcar a favorita. Também disse que os itens do menu apareciam numa tela e sumiam nas outras.

## O que a IA propôs

Um segundo script (`cliente.js`) que usa os mesmos dados da equipe. O que a Carla agenda na Navalha de Ouro aparece na agenda do dono, o cancelamento dela aparece como "Cancelado pelo cliente", e a assinatura dela é a que a equipe vê no saldo. As três telas fixas de estados da assinatura (pendente, ativa e em atraso) viram uma só tela de Planos, que passa pelos estados ao clicar, como no app. Os textos vêm de `Autoagendamento.tsx`, `MeusAgendamentos.tsx`, `PlanosDaBarbearia.tsx` (incluindo o cancelamento da assinatura do PR #143) e `AvisoDoPlano.tsx`.

## O que a equipe decidiu ou rejeitou

Valem as decisões 22 a 26 de [`docs/design/sistema.md`](../design/sistema.md). João pediu também a edição de um agendamento. O app não tem essa função. A IA perguntou em vez de inventar a regra, recomendou deixar a edição de fora, e João aceitou (decisão 27): para mudar algo, cancela-se e agenda-se de novo.

## Erros ou limites da IA

- O menu que mudava de tela para tela era uma sobra da fatia 4: a IA colou quatro links do mostruário dentro do menu do Agendar. Foi corrigido no #149.
- O teste de cliques falhou três vezes por erro do próprio teste: o login do cliente passou a abrir a favorita, o valor em reais usa um espaço que não quebra a linha, e uma expressão regular perdeu a barra ao passar pelo shell.
- O protótipo não refaz as regras do servidor sobre o que cai ao cancelar a assinatura ("Estes agendamentos serão cancelados:"). Como todos os agendamentos fictícios estão dentro do ciclo, a lista não aparece.

## Como foi verificado

Teste de cliques num Chrome controlado por script, com 31 verificações. Ele cobre:

- o login abrindo a favorita;
- o aviso do plano nos quatro casos (incluso, sem saldo, fora do plano e em atraso);
- "Agendamento confirmado." e "Você já tem um agendamento neste horário.";
- o agendamento novo em Meus agendamentos e na agenda do dono;
- o cancelamento com a confirmação do app;
- a assinatura: ativa, em atraso, de volta a ativa e cancelada;
- em outra barbearia: assinar, recusar, desistir e aprovar, com o saldo do plano;
- marcar e remover a favorita, e a faixa da favorita;
- o plano criado pelo dono aparecendo para o cliente;
- nenhum erro de JavaScript.

Os testes da equipe e das abas seguem passando. Nenhum arquivo de `src/` mudou.

## Aula relacionada

Aula 2: o teste de quem usa achou o que faltava antes de o visual chegar ao app.

## Atualização antes do PR (Lucas, 05/12/2026)

Lucas pediu ao Claude Code para aproveitar esta branch e abrir o PR. O agente juntou a branch de #149, já com a `main`, e rodou `npm run check` com o banco local. Na primeira vez, um teste (`fronteira-do-nucleo`) estourou o limite de 5 s ao carregar o ESLint; na segunda, tudo passou. Os critérios de aceitação foram repetidos num Chromium controlado por script, com 40 verificações sem falha. O script ficou fora do repositório.
