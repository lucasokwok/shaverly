# ADR 0008 — Publicação na Vercel em um projeto, com a API como função

- **Data:** 01/12/2026
- **Status:** proposto, aguardando confirmação de Lucas

## Contexto

O [ADR 0003](0003-postgresql-vercel-neon-docker.md) escolheu Vercel e Neon, e a [issue #46](https://github.com/lucasokwok/shaverly/issues/46) coloca o sistema no ar. A tela e a API precisam da mesma origem, porque o login depende de cookies e do repasse `/api/auth/*` ([ADR 0007](0007-neon-auth-com-repasse.md)).

## Decisão

- **Um projeto na Vercel**, com a raiz do repositório como diretório. A tela (`src/frontend/dist`) é servida como arquivos estáticos, e as rotas que não começam com `/api/` caem em `index.html`.
- **A API é uma função** em `api/index.js`, alcançada por uma regra de reescrita de `/api/(.*)`, que entrega os pedidos ao Fastify de `criarAppDoSistema`, o mesmo código do servidor local. A função importa o resultado de `npm run build`, pois a Vercel não compila o TypeScript do backend.
- **Node 24.x** pelo `engines` do `package.json` (o padrão da Vercel é o 26) e **uma única região, `gru1`**, perto do banco em São Paulo.
- **Variáveis de ambiente** apenas `DATABASE_URL` e `NEON_AUTH_URL`. As senhas das contas fictícias e as chaves de pagamento não vão para a Vercel.
- **O Neon é o mesmo projeto do desenvolvimento**, com o Auth já ativado e o endereço publicado cadastrado como domínio confiável. O banco da aplicação na Vercel é o Postgres desse projeto, e o Docker continua só no ambiente local.
- **Projeto único na Vercel:** dois projetos dariam duas origens, e o login depende da mesma origem.
- **Migrações e contas** rodam do computador de quem publica, contra a produção (`npm run db:preparar` e `npm run contas:criar`), não no deploy.

## Alteração de 04/12/2026 ([issue #109](https://github.com/lucasokwok/shaverly/issues/109))

Para validar o *webhook*, vão para a Vercel, somente em *Production*, `GATEWAY_DE_PAGAMENTO`, `URL_DO_SITE`, `ASAAS_WEBHOOK_TOKEN` e `ASAAS_API_KEY`, esta **somente do sandbox**: o sistema recusa outra chave. Chaves de produção continuam fora.

## Alternativas

- **Função `api/[...rota].js`, sem reescrita:** testada no primeiro deploy. Atendeu `/api/saude`, mas rotas com mais de um nível, como `/api/auth/*`, responderam 404 da Vercel.
- **Detecção automática do Fastify:** exige a entrada em `src/server.*` ou `src/app.*`, e a nossa fica em `src/backend/casca/`.
- **Vercel Services:** em beta, sem exemplo para Node e TypeScript.
- **Render ou Cloud Run:** servidor contínuo, que exigiria um ADR novo e a tela servida pelo Fastify.

## Consequências

- O desenvolvimento e a publicação compartilham as contas do Auth, aceitável com dados fictícios. Separar exigiria outro projeto ou branch do Neon, com outro endereço de login.
- Cada deploy guarda o pacote da função e a tela no armazenamento do plano. A estimativa é de algumas dezenas de MB por deploy, a conferir no primeiro.
- O primeiro pedido depois de um período parado pode demorar.
- O Neon Auth confere o domínio exato. Cada endereço novo precisa ser cadastrado, e o curinga `*.vercel.app` não deve ser usado.
- A migração não é automática: um deploy com mudança de banco exige rodar `db:preparar` antes.
- A entrega dos pedidos ao Fastify e as rotas `/api/*` foram testadas na Vercel ([resultados](../architecture/login.md)). A primeira forma, sem reescrita, falhou nas rotas de mais de um nível.
- **Prévias pausadas em 05/12/2026** ([issue #187](https://github.com/lucasokwok/shaverly/issues/187)), a pedido de Lucas: as prévias de cada push esgotaram a cota diária de publicações do plano gratuito. Com `"deploymentEnabled": false`, nenhuma branch publica sozinha, e o CI continua conferindo os PRs. Só voltam quando Lucas pedir: o valor passa a ser `{ "main": false }`.
- **Deploy da `main` pausado em 03/12/2026** ([issue #67](https://github.com/lucasokwok/shaverly/issues/67)): `git.deploymentEnabled` desliga o deploy automático da `main` no `vercel.json`, e os previews dos PRs continuam. O endereço publicado fica na última versão enviada. Para retomar, remova a linha `git` do `vercel.json`; para publicar antes disso, rode `npx vercel --prod` na `main` atualizada. Antes da apresentação, publique e confira o login e o agendamento no endereço público.
