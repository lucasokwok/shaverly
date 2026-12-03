# Telas da conta de cliente

- **Data:** 02/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#56](https://github.com/lucasokwok/shaverly/issues/56) · [PR #61](https://github.com/lucasokwok/shaverly/pull/61)

## Pedido

Seguir com o próximo item das prioridades sem esperar a revisão do PR da API (#60). A IA recomendou esperar, porque as telas dependem dela; João decidiu seguir.

## O que a IA propôs

O botão "Criar conta de cliente" no login; uma tela com nome completo, e-mail, telefone e senha; e uma área do cliente provisória, que só cumprimenta pelo nome até a fatia do agendamento. A conta é criada no serviço de login, a tela entra e grava nome e telefone pela API.

## Escolhas feitas pela IA e confirmadas por João antes do PR

- O telefone é conferido na tela antes de criar a conta no login, para não deixar uma conta sem dados quando o número é inválido.
- Senha com pelo menos 8 caracteres, o padrão do Better Auth, base do Neon Auth (não conferido no Neon).
- E-mail repetido (422 do login) e telefone repetido mostram a mesma mensagem, como na API.
- O PR parte da branch do #60.

## Erros ou limites da IA

- Os testes de `cadastrar` em `sessao.test.ts` foram escritos depois do código e passaram de primeira; os testes da tela vieram antes e falharam primeiro.
- Se o telefone já tiver conta, a conta no login fica criada sem dados; a tela de completar os dados vem no próximo PR.
- Não testado com o Neon Auth real: o ambiente local não tem `NEON_AUTH_URL`.

## Como verificar

Tipos, lint, build e testes locais verdes (backend 230/230, frontend 62/62).

## Aula relacionada

*Beyond the Code Factory* (fatia vertical); *Architectural Feedback* (testes de comportamento na fronteira da rede).
