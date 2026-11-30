# Reservas simultâneas do mesmo cliente

- **Data:** 30/11/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#35](https://github.com/lucasokwok/shaverly/issues/35) · [PR #36](https://github.com/lucasokwok/shaverly/pull/36)

## Pedido

Ao ler um resumo das regras, Lucas não se lembrava de ter permitido reservas simultâneas do mesmo cliente, perguntou o que a regra afetava e pediu a mudança, com um `/grill-me` antes.

## O que a IA propôs

Explicou o alcance da regra da RD-014 e recomendou mantê-la ou bloquear a mesma pessoa atendida. Depois, fez perguntas em rodadas. Na implementação: regras em `nucleo/reservas.ts`, trava do cadastro ([ADR 0006](../adr/0006-conflito-garantido-no-banco.md)), rota `GET /api/conflito` e a confirmação na tela.

## O que a equipe decidiu ou rejeitou

- **Rejeitou** manter a regra: o titular não reserva dois profissionais ao mesmo tempo.
- **Definiu** que dependentes podem, sem comparar nomes, até 4 reservas simultâneas.
- **Rejeitou** avisar somente ao salvar: com o titular ocupado, a tela pergunta se a reserva é para um dependente.
- **Rejeitou** a pergunta obrigatória "titular ou dependente": a reserva é do titular, com uma caixa desmarcada.
- **Aceitou** as demais recomendações (RD-016).
- **Aprovou**, antes do PR, as escolhas que a IA fez sozinha: botão desativado durante a consulta, pergunta na própria página, textos das mensagens, salvar permitido se a consulta falhar, caixa que continua marcada, conferência na troca de situação só quando ocupa mais tempo, prioridade da mensagem do limite, limite fixo no código e trava do cadastro sem restrição no banco.

## Erros ou limites da IA

- A segunda rodada de perguntas partiu da tela atual, com a escolha obrigatória, e precisou ser refeita.
- Não há restrição no banco para estas regras: dependem da trava do cadastro.
- Um teste existente usava o mesmo telefone para aceitar o mesmo horário com outro profissional e passou a usar outro cliente.
- O comando que encerrava os servidores da verificação no navegador encerrou o próprio terminal; o processo e o banco temporário foram removidos em seguida.

## Como foi verificado

Testes do núcleo, da API e da tela escritos antes do código e vistos falhar. `npm run check` passou: 174 testes no backend e 27 na interface, tipos, lint e build. Em um Chromium sem interface, contra um banco temporário: reserva do titular, pergunta com outro profissional, respostas "não" e "sim", caixa desmarcada repetindo a pergunta e gravação para o dependente. O limite de 4 e a troca de situação foram verificados só pelos testes automatizados.

## Aula relacionada

*Engineering Shared Understanding* (perguntas antes do código e critérios verificáveis); *Decoupling Decisions and Effects* (o núcleo decide com as reservas recebidas).
