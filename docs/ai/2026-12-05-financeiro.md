# Financeiro da barbearia (backend)

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#163](https://github.com/lucasokwok/shaverly/issues/163), PRs [#164](https://github.com/lucasokwok/shaverly/pull/164) (pagamentos) e [#165](https://github.com/lucasokwok/shaverly/pull/165) (API)

## Pedido

Preparar o backend dos gráficos, sem construir as telas, e dar o aceite formal à tecnologia do frontend.

## O que a IA propôs

Verificar o que o dashboard já servia; propor evolução por dia e por serviço; apontar que os pagamentos das mensalidades não eram guardados; mostrar também a parte da barbearia, de 90%.

## O que a equipe decidiu ou rejeitou

Lucas rejeitou os gráficos propostos e pediu algo mais simples: recebido por plano e por avulso, comissão total e por barbeiro. Acrescentou os cards de a receber e de mensalidades em atraso, quis o mês atual como padrão, retirou o cálculo da parte da barbearia e escreveu o texto do lembrete sobre as taxas. Aceitou o ADR 0001.

## Erros ou limites da IA

A primeira proposta de gráficos era maior do que a necessidade. Renovações anteriores à gravação dos pagamentos não podem ser recuperadas.

## Como foi verificado

Antes de gravar os pagamentos, os 2 testes novos falharam; antes da API, 3 de integração e o arquivo da regra, que não carregava. `npm run check` passou com o banco local. A entrega foi dividida em dois PRs, o da gravação dos pagamentos e o da API.

## Aula relacionada

Requisitos: perguntar o que a pessoa quer ver evitou construir gráficos que ninguém pediu.
