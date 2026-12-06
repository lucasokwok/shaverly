# Visual no app: planos e assinatura

- **Data:** 06/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#232](https://github.com/lucasokwok/shaverly/issues/232), [PR #233](https://github.com/lucasokwok/shaverly/pull/233)

## Pedido

Continuar o visual no app: depois do menu do cliente, os planos e a assinatura.

## O que a IA propôs

Um só cartão de plano para o dono e o cliente, a assinatura numa caixa com o selo da situação, e o formulário do dono aberto pelo botão Novo plano.

## O que a equipe decidiu ou rejeitou

Valem as decisões 10, 14, 15, 17 e 31 de [`docs/design/sistema.md`](../design/sistema.md).

## Erros ou limites da IA

- O roteiro no navegador esperava o aviso "Pagamento não confirmado" em qualquer atraso. Pela regra (issue #117), ele só vale para agendamentos depois do ciclo já pago. O erro era do roteiro, não do app.
- A recusa do pagamento simulado aparecia como erro; passou ao tom de atenção, como no protótipo.

## Como foi verificado

- Testes do frontend, tipos, lint e build.
- App com API e PostgreSQL locais, num banco descartável, com login falso local: criar, desativar e reativar planos; assinar, recusar, aprovar, desistir, atrasar e voltar a pagar.
- Capturas em 390 e 1440 px.
- Não verificado: o pagamento pelo Asaas, o login real (Neon Auth) e o site publicado.

## Aula relacionada

Aula 8: a regra escrita decidiu quem estava errado, o teste ou o app.
