# Completar o cadastro de cliente

- **Data:** 03/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#56](https://github.com/lucasokwok/shaverly/issues/56) / [PR #63](https://github.com/lucasokwok/shaverly/pull/63)

## Pedido

Seguir o `shaverly-fluxo` com o próximo item das prioridades: o autoagendamento (#56), na parte que faltava da conta de cliente (RF-072 e a alteração da RF-067, decididas na RD-019).

## O que a IA propôs

Dividir a parte que faltava em dois PRs, para ficar no verde: este, com a tela de completar o cadastro, e o próximo, com a conferência de e-mail e telefone antes de criar a conta. A sessão de uma conta sem liberação e sem dados passa a responder `sem-dados`, e a tela pede nome e telefone antes de qualquer outra.

## Escolhas feitas pela IA

- Completar primeiro, porque resolve as contas que já podem ter ficado pela metade no login.
- O nome `sem-dados` para o novo perfil da sessão.
- A tela reaproveita `POST /api/clientes`, com as mesmas recusas.
- A tela tem o botão Sair e o texto "Para agendar, informe seu nome e telefone."
- O teste que encerrava a sessão de uma conta sem liberação foi removido, porque a regra mudou; a saída com a liberação retirada durante o uso continua testada.

## Decisões da pessoa

- João aprovou as escolhas acima antes do PR.
- João rejeitou a proposta da IA de fazer o autoagendamento antes da conferência de e-mail e telefone: não faz sentido o cliente descobrir só depois de criar a conta que o telefone já é de outra. A ordem da issue foi mantida.

## Erros ou limites da IA

- Um teste novo usou primeiro um token sem e-mail e falhou por isso, não pela regra; foi corrigido antes da implementação.
- Não testado com o Neon Auth real nem no endereço publicado.

## Como verificar

Os testes novos falharam antes da implementação, no backend e na tela. Depois: tipos, lint, build e testes locais verdes (backend 232/232, frontend 64/64).

## Aula relacionada

*Testing Strategies and TDD* (vermelho, verde); *Beyond the Code Factory* (lotes pequenos: a fatia foi dividida para ficar abaixo de 300 linhas).
