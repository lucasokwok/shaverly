# Visual no app: menu do cliente

- **Data:** 06/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#230](https://github.com/lucasokwok/shaverly/issues/230), [PR #231](https://github.com/lucasokwok/shaverly/pull/231)

## Pedido

João perguntou se o front estava todo pronto. A IA listou o que faltava, e ele mandou prosseguir, começando pela área do cliente.

## O que a IA propôs

A área do cliente usar a mesma moldura da equipe, com uma seção por vez: Agendar, Meus agendamentos e Planos. A saudação "Olá, …" deu lugar ao nome no topo, como no protótipo; no celular, ele não aparece.

## O que a equipe decidiu ou rejeitou

Valem as decisões 5, 6, 7, 20, 29, 31 e 36 de [`docs/design/sistema.md`](../design/sistema.md).

## Erros ou limites da IA

- Planos só entra no menu depois que os dados chegam. Na primeira versão, quem trocasse de barbearia antes da resposta veria o menu da anterior. Um teste que falhava mostrou o caso, e a resposta atrasada passou a ser ignorada.
- Há dois botões "Agendar" na tela, o do menu e o do formulário, como no protótipo. Os testes passaram a procurar o do formulário.

## Como foi verificado

- Testes do frontend, tipos, lint e build.
- App com API e PostgreSQL locais, num banco descartável, com login falso local: criar conta, favorita, agendar, cancelar, assinar, atraso e troca de barbearia.
- Capturas em 390 e 1440 px.
- Não verificado: o login real (Neon Auth) e o site publicado.

## Aula relacionada

Aula 9: o defeito virou um teste que falhava antes da correção.
