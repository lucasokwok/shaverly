# Dependente no autoagendamento e regras de assinatura

- **Data:** 04/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#93](https://github.com/lucasokwok/shaverly/issues/93), [PR #94](https://github.com/lucasokwok/shaverly/pull/94)

## Pedido

Saber o próximo passo e decidir as regras de assinatura por `/grill-me`.

## O que a IA propôs

Planos com descrição em texto livre, sem controle de uso; assinatura só para o titular; dependente apenas pelo balcão; benefícios construídos depois do adapter real.

## O que a equipe decidiu ou rejeitou

Lucas rejeitou o texto livre: o plano lista serviços com quantidade, inclui dependentes, e o sistema controla o uso. Pediu o dependente no autoagendamento como primeira entrega. Propôs ciclo de 30 dias e, informado de que a cobrança mensal varia, escolheu o ciclo até a próxima cobrança. Registrado na RD-023.

## Erros ou limites da IA

Apresentou a RF-060 como se o dependente não estivesse previsto no autoagendamento, quando ela já o confirmava. Deu como exemplo de mês um intervalo de 30 dias antes de tratar da data de cobrança. A explicação sobre a ficha levou a entender que ela guardava os agendamentos.

## Como foi verificado

Três testes novos (dois de integração e um de tela) falharam antes do código. Depois, `npm run check` passou com o banco local: 280 testes no backend e 92 no frontend. A tela não foi conferida no navegador.

## Aula relacionada

Engineering Shared Understanding: perguntas antes do código mudaram o escopo dos planos.
