# Publicação na Vercel

- **Data:** 01/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#46](https://github.com/lucasokwok/shaverly/issues/46) · [PR #49](https://github.com/lucasokwok/shaverly/pull/49)

## Pedido

Publicar o sistema na Vercel e indicar as pastas, as configurações e os modelos a usar.

## O que a IA propôs

Uma consulta à documentação da Vercel e do Neon, antes de desenhar a publicação, mostrou que o Fastify não seria detectado pela nossa estrutura de pastas. Propôs um projeto único, com a API como função, e um ADR ([ADR 0008](../adr/0008-publicacao-na-vercel.md)). Respondeu a perguntas sobre armazenamento, alternativas à Vercel e o efeito de pausar projetos.

## O que a equipe decidiu ou rejeitou

- **Decidiu** publicar agora, depois de a IA argumentar a ordem da RD-018. Lucas havia achado cedo, porque faltam funcionalidades.
- **Questionou** se a tarefa precisava de issue e de limite de tempo. A IA manteve a issue, pela regra 1 do `AGENTS.md`, e trocou o limite por um ponto de decisão após duas tentativas de ajuste.
- **Confirmou** as escolhas da IA (função `api/index.js` com reescrita, uma região, Node 24.x, migrações do computador e sem biblioteca da Vercel para o *pool*) e pediu o merge.
- **Limpou** os projetos antigos da Vercel para liberar armazenamento.
- **Rejeitou** o pedido de um projeto de produção separado no Neon, já que o teste com o Neon e as contas já existiam. A IA aceitou e reaproveitou o projeto.
- **Perguntou** se seriam dois projetos na Vercel, um para a tela e outro para a API. A IA respondeu que seria um só, pela origem única.

## Escolhas feitas pela IA e confirmadas por Lucas antes do PR

- A API como função `api/index.js`, com reescrita de `/api/(.*)`, que importa o `dist`, em vez do arquivo `src/server.*` detectado ou do Services (beta).
- Uma única região, `gru1`, e Node 24.x.
- Migrações e contas rodadas do computador, não no deploy.
- Sem biblioteca da Vercel para o *pool* do banco.

## Erros ou limites da IA

- Pediu sem necessidade um projeto de produção separado e senhas diferentes das locais, em um trabalho com dados fictícios.
- A configuração da Vercel começou como uma proposta baseada na documentação e em testes locais. A primeira versão falhou no deploy e precisou de uma correção.
- Vários pontos não puderam ser confirmados na documentação, entre eles os limites do plano gratuito, a região `gru1` e o *pool* do Neon.
- Ao registrar os resultados, a IA usou `git add docs` em vez de adicionar os arquivos pelo nome, e o commit levou `docs/aulas/` (material do professor) à branch pública, violando a regra 8. Lucas autorizou refazer o commit e substituir a branch com `--force-with-lease`; a branch foi corrigida minutos depois. O GitHub pode manter o commit antigo acessível pelo hash por algum tempo. A proteção contra repetição virou a [issue #47](https://github.com/lucasokwok/shaverly/issues/47) e o PR #48 (`docs/aulas/` no `.gitignore`). Lucas apagou a pasta do computador e **descartou os dois**, pois nada depende dela. A [issue #50](https://github.com/lucasokwok/shaverly/issues/50) tirou da regra 8 a menção à pasta e manteve a orientação de adicionar arquivos pelo nome.
- A primeira configuração (`api/[...rota].js`) falhou no primeiro deploy: rotas com mais de um nível, como `/api/auth/*`, davam 404 da Vercel, e a tela mostrava "Não foi possível conferir o seu acesso.". A simulação local não detectou, pois não reproduz o roteamento da Vercel.
- Na simulação local da função, o primeiro teste deu *timeout* na conexão com o Neon, e as três repetições passaram.

## Como foi verificado

Simulação local da função e, depois do deploy, testes no endereço publicado: rotas, login e perfis nas quatro contas, rotas de vários níveis e login no Chromium e no Firefox com cookies de terceiros bloqueados ([resultados](../architecture/login.md)). **Não verificados:** Safari, a origem não confiável com o código esperado (veio 404 em vez de 403), o tamanho real do deploy no armazenamento e a volta da branch de produção para a `main`.

## Aula relacionada

*The Architecture of Feedback* (deploy contínuo); *Engineering in Production* (publicar cedo).
