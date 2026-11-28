# Cancelamento, conclusão e histórico

- **Data:** 28/11/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#32](https://github.com/lucasokwok/shaverly/issues/32) · [PR #33](https://github.com/lucasokwok/shaverly/pull/33)

## Pedido

Fazer o `/grill-me` sobre cancelamento, conclusão, falta e histórico, registrar as retrospectivas das prioridades 1 e 2 e implementar.

## O que a IA propôs

Perguntas em rodadas com recomendações. Na implementação: regras em `nucleo/situacao.ts`, restrição do banco atualizada ([ADR 0006](../adr/0006-conflito-garantido-no-banco.md)), agenda por dia e histórico por telefone.

## O que a equipe decidiu ou rejeitou

- **Rejeitou** cancelar somente antes do início: cancela-se antes, durante ou depois.
- **Rejeitou** conclusão apenas manual: quem passa do fim é presumido concluído.
- **Rejeitou** não permitir concluir antes do fim.
- **Restringiu** o atendimento sem agendamento: só quem puder ser registrado pela tela.
- **Acrescentou** a intenção de logins de dono, barbeiro, cliente e barbearia, com registro de quem alterou.
- **Trocou** o nome "Marcado" por "Agendado".
- Ao ver as escolhas da IA antes do PR, **exigiu** confirmação no cancelamento.
- **Aprovou** voltar a Agendado antes do fim também para falta e conclusão.
- Diante de um exemplo, **rejeitou** a recomendação de aceitar a limitação e pediu para guardar quando o atendimento terminou.
- **Aceitou** as demais recomendações e os rascunhos das retrospectivas.

## Erros ou limites da IA

- As perguntas não cobriram se uma falta ou conclusão registrada por engano podia voltar a Agendado. A primeira versão só desfazia o cancelamento; a regra foi perguntada e incluída antes do PR.
- Escolhas da IA sem discussão: nomes dos botões e textos das telas, o formato da confirmação na própria linha, histórico do mais recente para o mais antigo, cancelados de datas futuras também no histórico e a mensagem de telefone inválido sem o trecho "ou deixe em branco".
- A primeira versão usava o momento da última alteração como fim do atendimento. Uma conclusão antecipada trocada e depois refeita voltava a ocupar o horário inteiro e podia ser recusada. A IA recomendou aceitar; a equipe pediu a correção.
- Sem término antecipado registrado, voltar para concluído ainda ocupa o horário inteiro: uma falta cujo tempo liberado foi vendido não vira concluído depois do fim.
- A agenda aberta não se atualiza sozinha: os botões refletem o momento da última consulta, e o servidor valida de novo.
- A tela continua sem design visual.

## Como foi verificado

Testes do núcleo, da API e da tela escritos antes do código e vistos falhar (no núcleo, porque o módulo ainda não existia). `npm run check` passou. Em um Chromium sem interface, contra um banco temporário: falta e conclusão em um agendamento em andamento, troca de dia, cancelamento com o horário de volta à lista, cancelamento desfeito e histórico. A confirmação do cancelamento, o desfazer de falta e conclusão e o término antecipado vieram depois dessa conferência e foram verificados só pelos testes automatizados. O resultado do CI está no PR.

## Aula relacionada

*Engineering Shared Understanding* (perguntas antes do código e critérios verificáveis); *Decoupling Decisions and Effects* (o núcleo decide a mudança com o relógio recebido).
