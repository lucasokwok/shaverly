# Publicação na Vercel

- **Data:** 01/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#46](https://github.com/lucasokwok/shaverly/issues/46)

## Pedido

Publicar o sistema na Vercel e indicar as pastas, as configurações e os modelos a usar.

## O que a IA propôs

Uma consulta à documentação da Vercel e do Neon, antes de desenhar a publicação, mostrou que o Fastify não seria detectado pela nossa estrutura de pastas. Propôs um projeto único, com a API como função, e um ADR ([ADR 0008](../adr/0008-publicacao-na-vercel.md)). Respondeu a perguntas sobre armazenamento, alternativas à Vercel e o efeito de pausar projetos.

## O que a equipe decidiu ou rejeitou

- **Decidiu** publicar agora, depois de a IA argumentar a ordem da RD-018. Lucas havia achado cedo, porque faltam funcionalidades.
- **Questionou** se a tarefa precisava de issue e de limite de tempo. A IA manteve a issue, pela regra 1 do `AGENTS.md`, e trocou o limite por um ponto de decisão após duas tentativas de ajuste.
- **Limpou** os projetos antigos da Vercel para liberar armazenamento.
- **Rejeitou** o pedido de um projeto de produção separado no Neon, já que o teste com o Neon e as contas já existiam. A IA aceitou e reaproveitou o projeto.
- **Perguntou** se seriam dois projetos na Vercel, um para a tela e outro para a API. A IA respondeu que seria um só, pela origem única.

## Escolhas feitas pela IA, a confirmar antes do PR

- A API como função `api/index.js`, com reescrita de `/api/(.*)`, que importa o `dist`, em vez do arquivo `src/server.*` detectado ou do Services (beta).
- Uma única região, `gru1`, e Node 24.x.
- Migrações e contas rodadas do computador, não no deploy.
- Sem biblioteca da Vercel para o *pool* do banco.

## Erros ou limites da IA

- Pediu sem necessidade um projeto de produção separado e senhas diferentes das locais, em um trabalho com dados fictícios.
- A configuração da Vercel é uma proposta baseada na documentação e em testes locais. Ainda não foi publicada.
- Vários pontos não puderam ser confirmados na documentação, entre eles os limites do plano gratuito, a região `gru1` e o *pool* do Neon.
- A primeira configuração (`api/[...rota].js`) falhou no primeiro deploy: rotas com mais de um nível, como `/api/auth/*`, davam 404 da Vercel, e a tela mostrava "Não foi possível conferir o seu acesso.". A simulação local não detectou, pois não reproduz o roteamento da Vercel.
- Na simulação local da função, o primeiro teste deu *timeout* na conexão com o Neon, e as três repetições passaram.

## Como foi verificado

Simulação local da função, chamando o `handler` com o resultado do build: saúde, recusa sem sessão, login real com corpo pelo repasse e perfil com token, três vezes. O restante depende do deploy.

## Aula relacionada

*The Architecture of Feedback* (deploy contínuo); *Engineering in Production* (publicar cedo).
