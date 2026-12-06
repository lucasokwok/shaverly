# Visual no app: escolhas do agendamento

- **Data:** 06/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#226](https://github.com/lucasokwok/shaverly/issues/226), [PR #228](https://github.com/lucasokwok/shaverly/pull/228)

## Pedido

Seguir com o visual no app, fiel ao protótipo. O que ele não definir é perguntado antes do merge.

## O que a IA propôs

Mudar os componentes que o balcão e o cliente já dividem: profissionais em grade com foto, horários em botões e o dia num calendário. Os botões continuam sendo campos de opção, para o teclado e os leitores de tela.

## O que a equipe decidiu ou rejeitou

Valem as decisões 15, 19, 26 e 31 de [`docs/design/sistema.md`](../design/sistema.md).

## Erros ou limites da IA

- A primeira versão incluía o botão que abre o formulário e passou de 500 linhas. Foi dividida; o botão vem no PR seguinte.
- O aviso do plano ficou com negrito sobre negrito, visto só na captura de tela.
- Um teste do cliente contava as consultas sem esperar por elas e falhou uma vez. Agora espera.
- Sem horário livre no dia não há opção a exigir, e Agendar chega ao servidor, que recusa com "Informe uma data e hora válidas.". Antes, o navegador barrava.

## Como foi verificado

- Testes do frontend, tipos, lint e build.
- App com API e PostgreSQL locais, num banco descartável, com login falso local: agendar como cliente e no balcão, dia fora do limite, escolha pelas setas do teclado.
- Capturas em 390 e 1440 px.
- Não verificado: o login real (Neon Auth), fotos reais de barbeiros e o site publicado.

## Aula relacionada

Aula 4: PRs pequenos, com um comportamento cada.
