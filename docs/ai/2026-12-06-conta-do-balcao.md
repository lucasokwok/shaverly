# Conta do balcão gerada pelo dono (backend)

- **Data:** 06/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#243](https://github.com/lucasokwok/shaverly/issues/243), [PR #245](https://github.com/lucasokwok/shaverly/pull/245) (núcleo) e [PR #246](https://github.com/lucasokwok/shaverly/pull/246) (rota e banco)

## Pedido

Implementar a issue #243: o dono gera a conta do balcão e recebe o e-mail e a senha uma única vez, sem o comando `npm run contas:criar`. Só o backend; a aba "Preferências" é a issue seguinte.

## O que a IA propôs

- Núcleo puro `nucleo/conta-do-balcao.ts`: e-mail a partir do nome da barbearia, escolha do primeiro e-mail livre, senha de 8 caracteres sem os confundíveis (a aleatoriedade entra como parâmetro, `crypto.randomInt` na casca) e a decisão "só uma subconta por barbearia".
- Rota `GET` e `POST /api/conta-do-balcao`, só do dono (ação nova `gerir-conta-do-balcao`), com `Cache-Control: no-store`.
- A geração roda numa transação com a barbearia travada, como o convite de barbeiro, e inclui a chamada ao login. Assim, dois pedidos simultâneos geram uma conta só. O custo é a barbearia ficar travada até 10 s se o login demorar.
- Os e-mails em uso são buscados em clientes, equipe, convites e na tabela do Neon Auth (quando existe), em vez de tentar cadastrar e interpretar o 422.

## Divisão em dois PRs

A issue estimava até 300 linhas; a implementação deu 531 (alerta vermelho). A IA dividiu, como a issue previa: o PR #245 com o núcleo puro, a ação de permissão, a RD-027 e o termo no `CONTEXT.md`, e um segundo com a rota, o banco, os testes de integração e este registro. O segundo ficou no amarelo, porque os testes de integração são a maior parte e não se separam da rota.

## O que a equipe decidiu ou rejeitou

As decisões vieram da issue, fechadas por `/grill-me` com Lucas em 06/12/2026, e foram registradas na RD-027: uma subconta por barbearia, e-mail sintético, senha mostrada uma vez, sem convite, troca ou remoção. Lucas pediu a implementação e o merge se o CI passar.

## Erros ou limites da IA

- **Mínimo de senha do Neon Auth não verificado.** A issue pedia testar no projeto de desenvolvimento. A IA tentou um cadastro de teste com senha de 8 caracteres; o modo automático do Claude Code negou, pois criaria uma conta de verdade no serviço, e a IA não contornou. O código usa 8 (`SENHA_MINIMA`). Se o Neon exigir mais, o cadastro será recusado e o dono verá "tentar de novo" (502) até a constante subir.
- No primeiro teste da regra do e-mail, a IA esperava "corteecia2" para "Corte & Cia. 2", mas o `&` é removido: o correto é "cortecia2". O erro estava no teste, não no código.
- A senha sorteada não garante ao menos um número e uma letra; a issue só pede "letras e números".

## Como foi verificado

- Testes escritos antes e vistos falhar: 15 de unidade do núcleo, 1 de permissão e 14 de integração (banco real e login falso): geração e entrada, o que a subconta vê e não vê, senha fora do banco e dos logs, barbearia com subconta (inclusive a do comando), pedidos simultâneos, e-mail já usado no login, nomes iguais, falha e queda do login, perfis e isolamento entre barbearias.
- Não verificado: cadastro no Neon Auth real; entrada pela tela com a conta gerada.

## Aula relacionada

Aula 3: a regra nasce no núcleo puro e a casca só liga banco, HTTP e login.
