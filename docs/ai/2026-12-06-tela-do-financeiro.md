# Tela do financeiro

- **Data:** 06/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#210](https://github.com/lucasokwok/shaverly/issues/210) / [#211](https://github.com/lucasokwok/shaverly/pull/211)

## Pedido

Deixar o front coerente com o back. A varredura do mesmo dia mostrou que `GET /api/financeiro` era a única rota de negócio sem tela.

## O que a IA propôs

Uma seção "Financeiro" para o dono, com os cards, os períodos e o lembrete da RD-025. A consulta por período saiu do Dashboard para `PorPeriodo.tsx`, usada pelas duas telas.

## O que a equipe decidiu ou rejeitou

- A IA recomendou adiar a tela, por ser dia do congelamento (06/12). João pediu para seguir.
- O gráfico de barras continua fora (decisão 33 de [`docs/design/sistema.md`](../design/sistema.md)); a comissão por barbeiro vai em tabela.

## Erros ou limites da IA

- Três textos não estavam na RD-025 e foram escritos pela IA, para a equipe conferir: "Escolha um período de até 366 dias.", "(mensalidades: … · avulsos: …)" e "(assinaturas: …)".
- A tela não foi aberta com uma conta real: o login exige senha, que o agente não digita.

## Como foi verificado

`Financeiro.test.tsx` foi escrito antes e falhou; depois, passou com 5 testes, incluindo que a subconta e o barbeiro não veem nem consultam o financeiro. Os testes do Dashboard passaram sem mudança. Tipos, lint, build, 180 testes do frontend e 561 do backend, com o banco local, sem falhas.

## Aula relacionada

Aula 9: os testes do Dashboard protegeram a refatoração. Aula 3: a fatia vertical só termina quando quem usa vê o resultado.
