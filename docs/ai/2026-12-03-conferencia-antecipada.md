# Conferência de e-mail e telefone antes de criar a conta

- **Data:** 03/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#56](https://github.com/lucasokwok/shaverly/issues/56) / [PR #66](https://github.com/lucasokwok/shaverly/pull/66)

## Pedido

Seguir o `shaverly-fluxo` com a próxima parte da conta de cliente: conferir e-mail e telefone antes de criar a conta no serviço de login (RF-072), com a resposta genérica decidida na RD-019.

## O que a IA propôs

Uma rota aberta, `POST /api/clientes/conferencia`, com `{ email, telefone }` no corpo: `204` livres, `409 ja-cadastrado` se algum tem conta, `400 telefone-invalido`. A tela chama a rota antes do cadastro no login. Antes do código, a IA fez perguntas pelo `/grill-me`.

## O que a equipe decidiu ou rejeitou

- João manteve a ordem da issue: conferência antes do autoagendamento. A IA tinha proposto o contrário.
- João pediu que o PR fosse empilhado no #63, já que o Lucas ainda não tinha aprovado aquele PR.
- O e-mail é comparado sem maiúsculas e sem espaços nas pontas.
- Se a conferência falhar por rede ou servidor, a conta não é criada: "Não foi possível conferir os dados. Tente de novo."
- Aceitos como a IA propôs: o e-mail com liberação da equipe conta como já cadastrado; sem limite de tentativas agora (risco aceito na RD-019, melhoria para a aula 12); a corrida entre conferir e gravar fica coberta pelo banco e pela tela de completar o cadastro; o formato da rota.

## Erros ou limites da IA

- A IA rodou `npx prettier` em uma pasta inteira, num projeto que não usa prettier, e reformatou 15 arquivos que não tinha alterado. Percebeu no `git status` e refez os arquivos a partir do último commit, só com as mudanças da tarefa. A pedido do João, a regra 11 do `AGENTS.md` e um passo da skill passaram a impedir isso ([issue #64](https://github.com/lucasokwok/shaverly/issues/64)).
- Na primeira rodada de `npm run check`, o teste "impede importar banco" estourou o tempo de 5 segundos por carga da máquina; com `--maxWorkers=2`, a suíte passou inteira.
- Não testado com o Neon Auth real nem no endereço publicado.

## Como foi verificado

Os testes novos falharam antes da implementação: 6 no backend (a rota respondia 404 e a função não existia) e 3 na tela. Depois: tipos, lint e build sem erro; backend 238/238 (com `--maxWorkers=2`) e frontend 67/67.

## Aula relacionada

*Requisitos e domínio na era da IA* (o `/grill-me` antes do código, a regra registrada na RD-019); *Testing Strategies and TDD* (vermelho, verde); *Segurança e qualidade* (rota aberta com resposta genérica e validação de entrada).
