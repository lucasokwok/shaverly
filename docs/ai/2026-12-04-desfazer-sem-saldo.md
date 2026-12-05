# Desfazer um cancelamento sem saldo

- **Data:** 04/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#115](https://github.com/lucasokwok/shaverly/issues/115), [PR #116](https://github.com/lucasokwok/shaverly/pull/116)

## Pedido

Fazer o merge do PR #114, já aprovado por João, e seguir para a entrega seguinte.

## O que a IA propôs

Perguntar antes do código o que fazer com um atendimento de um ciclo que já virou, recomendando conferir a cota do ciclo anterior. Aplicar a mesma conferência a quem passa de cancelado direto para concluído ou falta.

## O que a equipe decidiu ou rejeitou

Lucas aceitou conferir o ciclo anterior. A recusa sem saldo já tinha sido decidida por ele na entrega anterior.

## Erros ou limites da IA

O início do ciclo anterior é calculado como um mês antes do atual, porque as datas passadas não são guardadas. A tela não foi vista no navegador.

## Como foi verificado

Antes da implementação, 8 testes novos falharam; o do avulso já passava, pois confirma que nada muda.

## Aula relacionada

Testes: a regra no núcleo puro e a ida e volta contra o banco real.
