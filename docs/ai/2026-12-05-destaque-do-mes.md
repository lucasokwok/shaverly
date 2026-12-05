# Destaque no agendamento sem preferência

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#170](https://github.com/lucasokwok/shaverly/issues/170), PRs [#172](https://github.com/lucasokwok/shaverly/pull/172) (API) e [#173](https://github.com/lucasokwok/shaverly/pull/173) (tela)

## Pedido

Segundo item da prioridade 6: o destaque do mês e a sua prioridade (RF-026, RF-027).

## O que a IA propôs

O destaque como mais uma chave na ordem de tentativas: se ocupado ou sem o serviço, a vez passa pelo critério. Na tela, a prioridade e um destaque para o mês atual e outro para o próximo, com os meses gravados.

## O que a equipe decidiu ou rejeitou

Lucas rejeitou, depois de implementados, a escolha mês a mês e o registro dos meses: quis uma lista única com os barbeiros, que vale ao ser escolhida e fica até a troca. Isso altera a RF-026 e a RF-027.

## Erros ou limites da IA

A primeira versão seguia a RF-027 ao pé da letra e foi refeita; a migração dela, ainda sem commit, foi desfeita no banco local e gerada de novo. A estrela na foto fica para a entrega das fotos.

## Como foi verificado

Antes da primeira versão, falharam 6 testes do backend e 1 de tela; antes da segunda, 3 do backend e 2 de tela. `npm run check` passou com o banco local: 500 testes no backend e 152 no frontend. Com o Playwright, em banco e login locais, o destaque escolhido na lista ficou gravado, e três agendamentos seguidos sem preferência foram para ele, sem erro no console.

## Aula relacionada

Testes: o sorteio como valor de entrada deixa a ordem conferível sem repetir o teste.
