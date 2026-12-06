# Agendamento clicável igual ao do app

- **Data:** 06/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#207](https://github.com/lucasokwok/shaverly/issues/207) / [#208](https://github.com/lucasokwok/shaverly/pull/208)

## Pedido

Varrer o protótipo e o repositório atrás do que o backend faz e o front não mostra e, em seguida, refatorar o protótipo com as skills novas.

## O que a IA propôs

A varredura comparou rotas, campos e mensagens do backend com o app e com o protótipo:

- **Backend sem tela:** só `GET /api/financeiro`, o que a RD-025 já previa.
- **Tela sem backend:** o cabeçalho da decisão 5 mostra o nome da barbearia e o da pessoa, mas `GET /api/sessao` devolve à equipe só o perfil e o profissional.
- **Protótipo atrás do app:** as telas clicáveis não tinham "Sem preferência", a escolha pela foto, os horários em botões nem o aviso do plano para a equipe.

Este PR corrige o agendamento, com o mesmo código para a equipe e o cliente.

## O que a equipe decidiu ou rejeitou

Nenhuma decisão visual nova: valem as decisões 22 a 34 e os textos do app. A tela do financeiro e os nomes no cabeçalho ficaram para João e Lucas decidirem.

## Erros ou limites da IA

- O protótipo anterior, feito pela IA, não devolvia a cota ao cancelar, mantinha o horário ocupado na falta e mostrava o aviso do plano antes do horário. As três regras já estavam nos requisitos.
- A busca de cliente do balcão continua só em `balcao.html`, sem cliques.
- O primeiro teste falhou porque o navegador usou o script antigo em cache. Ao testar, recarregue com Ctrl+F5.

## Como foi verificado

Testes de cliques num Chrome controlado por script, sem falhas: abas (14 verificações), equipe (42) e cliente (41, com 10 novas). Conferido em capturas de 390 e 1440 px. Nenhum arquivo de `src/` mudou.

## Aula relacionada

Aula 8: o protótipo segue as regras registradas, e o que falta definir vira pergunta.
