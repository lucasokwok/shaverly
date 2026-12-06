# Varredura das telas e dia sem horários

- **Data:** 06/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#215](https://github.com/lucasokwok/shaverly/issues/215) / [#216](https://github.com/lucasokwok/shaverly/pull/216)

## Pedido

Varrer cada funcionalidade das telas para ver se funciona como deveria.

## O que a IA propôs

Usar o app inteiro num navegador controlado por script, com a API e o PostgreSQL reais, nos perfis dono, subconta, barbeiro e cliente. O login foi trocado por um falso, local, e o banco era descartável.

A varredura achou um defeito: marcar um dia de trabalho sem horários dizia "Salvo.", mas o dia não era gravado. Agora a tela manda o dia, e o servidor recusa com a mensagem que já existia.

## O que a equipe decidiu ou rejeitou

João pediu a varredura. Nenhuma regra nova: a recusa usa a regra de escala que o backend já tinha.

## Erros ou limites da IA

- Parte das falhas apontadas era do próprio roteiro, que não conhecia a regra do ciclo seguinte do plano ou não achava um campo. Cada uma foi conferida nos requisitos antes de virar defeito.
- Não foram testados o Neon Auth, o pagamento pelo Asaas nem o site publicado.

## Como foi verificado

O teste novo em `Barbeiros.test.tsx` falhou antes da correção e passou depois. No app, o dia sem horários é recusado, e com horários é gravado. Os roteiros de cliques não estão no repositório.

## Aula relacionada

Aula 9: os testes de unidade passavam; o defeito só apareceu usando o sistema de ponta a ponta.
