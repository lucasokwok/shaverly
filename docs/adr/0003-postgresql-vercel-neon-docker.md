# ADR 0003 — PostgreSQL, Vercel, Neon e Docker local

- **Data:** 28/11/2026
- **Status:** proposto, aguardando revisão no PR

## Contexto

A entrega deve estar hospedada gratuitamente e rodar de forma reproduzível. Um integrante já usa a Vercel e quer aprender Docker.

## Decisão

- Frontend e backend na **Vercel** (o Fastify roda como função).
- **PostgreSQL** no **Neon** em produção.
- **Docker Compose** para o banco no ambiente local e nos testes.

## Alternativas

- SQLite: simples no local, inadequado para a hospedagem escolhida.
- Render: o serviço gratuito dorme sem uso e o banco gratuito expira.

## Consequências

- O plano gratuito da Vercel é restrito a uso não comercial.
- O backend em função não mantém estado em memória entre requisições.
- A publicação não usa a imagem Docker.
- Limites dos planos gratuitos ainda precisam ser conferidos na configuração.
