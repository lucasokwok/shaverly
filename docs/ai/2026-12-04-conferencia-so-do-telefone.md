# Conferência antes do cadastro só pelo telefone

- **Data:** 04/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#77](https://github.com/lucasokwok/shaverly/issues/77), [PR #78](https://github.com/lucasokwok/shaverly/pull/78)

## Pedido

Não repetir no sistema o que o serviço de login já faz, como recusar e-mail repetido.

## O que a IA propôs

Retirar a consulta de e-mail da conferência antes do cadastro, mantendo a do telefone e a unicidade no banco.

## O que a equipe decidiu ou rejeitou

- Lucas definiu o princípio e aprovou a mudança (RD-020).

## Erros ou limites da IA

- Propôs antes retirar também a unicidade do e-mail no banco e voltou atrás ao considerar a troca do serviço de login.

## Como foi verificado

Os testes novos falharam antes da mudança. Depois, `npm run check` no banco local. No Neon Auth, um script descartável confirmou que o mesmo e-mail com outras maiúsculas é recusado (422); ficou no serviço uma conta fictícia sem acesso. A tela não foi testada contra o Neon Auth.

## Aula relacionada

*Secure Systems Architecture*: autenticação delegada ao serviço de login, e menos informação em rota aberta.
