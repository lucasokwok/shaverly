# Visual no app: botão do novo agendamento

- **Data:** 06/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#227](https://github.com/lucasokwok/shaverly/issues/227), [PR #229](https://github.com/lucasokwok/shaverly/pull/229)

## Pedido

Continuar o visual no app. É a segunda metade do formulário, separada da #226 pelo tamanho.

## O que a IA propôs

O formulário só existe enquanto está aberto: fechar descarta o digitado, como no protótipo. A confirmação passou para a Agenda, porque o formulário some ao salvar.

## O que a equipe decidiu ou rejeitou

Valem as decisões 4, 14 e 15 de [`docs/design/sistema.md`](../design/sistema.md). "Fechar" é o texto do protótipo.

## Erros ou limites da IA

- No protótipo, a agenda vai para o dia do agendamento salvo. O app continua no dia em que estava; isso não foi mudado, por ser comportamento.

## Como foi verificado

- Testes do frontend, tipos, lint e build.
- App com API e PostgreSQL locais, num banco descartável, com login falso local: abrir, buscar o cliente, agendar, confirmação, Fechar, e o barbeiro sem o botão.
- Capturas em 390 e 1440 px.
- Não verificado: o login real (Neon Auth) e o site publicado.

## Aula relacionada

Aula 3: fatias pequenas, cada uma utilizável.
