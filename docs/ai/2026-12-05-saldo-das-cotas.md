# Saldo das cotas na tela

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#126](https://github.com/lucasokwok/shaverly/issues/126), PRs [#127](https://github.com/lucasokwok/shaverly/pull/127) (API) e [#128](https://github.com/lucasokwok/shaverly/pull/128) (telas)

## Pedido

Mostrar o saldo das cotas enquanto o João revisava os PRs do aviso.

## O que a IA propôs

Mostrar por serviço o que resta no ciclo pago, separado entre titular e dependentes, no "Minha assinatura" do cliente e no novo agendamento do balcão; em atraso, um aviso no lugar das quantidades.

## O que a equipe decidiu ou rejeitou

Lucas aceitou essas regras, antes da entrega do aviso. Ao revisar as escolhas da implementação, perguntou sobre a omissão dos serviços que o plano não inclui e a manteve.

## Erros ou limites da IA

No backend, a IA escreveu os testes e o código no mesmo passo, sem vê-los falhar antes. Depois, retirou temporariamente o código e confirmou que os 5 testes novos falham sem ele; isso não é a ordem do TDD. As telas não foram vistas no navegador.

## Como foi verificado

A entrega foi dividida em dois PRs, o da API e o das telas. Nas telas, 4 testes novos falharam antes da implementação. `npm run check` passou com o banco local: 399 testes no backend e 122 no frontend.

## Aula relacionada

Testes: escrever o teste depois mostra que ele detecta a falta do código, mas não que ele guiou o desenho.
