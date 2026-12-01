# Planejamento do login da equipe

- **Data:** 30/11/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#39](https://github.com/lucasokwok/shaverly/issues/39) · [PR #41](https://github.com/lucasokwok/shaverly/pull/41)

## Pedido

Planejar o login, começando por uma pergunta sobre serviços gratuitos, com `/grill-me` e `/to-spec`.

## O que a IA propôs

Comparou o Google direto, o Neon Auth e o Clerk e recomendou o Google direto. Pesquisou a documentação do Neon Auth, fez rodadas de perguntas e publicou a especificação na issue.

## O que a equipe decidiu ou rejeitou

- **Rejeitou** a recomendação do Google direto e escolheu o Neon Auth.
- **Mudou** o plano: primeiro permitir cadastro com Google como opção, depois adiar o Google e a verificação de e-mail.
- **Definiu** os perfis de dono, subconta, barbeiro e cliente, o dashboard com comissão e a ideia de benefícios.
- **Dispensou** registrar quem realiza cada ação.
- **Decidiu** que o barbeiro vê o telefone dos próprios agendamentos.
- **Decidiu** que conta não liberada não entra e que os acessos usam e-mails fictícios.
- **Aceitou** as demais recomendações e os pontos de teste (RD-018).

## Erros ou limites da IA

- A primeira rodada partiu do login só com Google e precisou ser refeita duas vezes, conforme o plano mudou.
- A área do cliente (RD-017) entrou na `main` durante o planejamento, e as perguntas só foram revistas quando Lucas avisou.
- A leitura da documentação foi feita por um agente auxiliar. Nada do Neon Auth foi testado.

## Como foi verificado

Mudança só de documentação. Nenhum código foi alterado, e o login não está implementado.

## Aula relacionada

*Engineering Shared Understanding* (perguntas antes do código); *Secure Systems Architecture* (autenticação, autorização e risco registrado).
