# ADR 0001 — TypeScript no backend e no frontend

- **Data:** 28/11/2026
- **Status:** proposto, aguardando revisão no PR

## Contexto

Dupla com 9 dias até a apresentação. Os exemplos de *Functional Core / Imperative Shell* das aulas usam TypeScript.

## Decisão

TypeScript em todo o projeto: Fastify (backend), React com Vite (frontend), Zod (validação), Vitest e Playwright (testes), npm workspaces.

## Alternativas

Linguagens diferentes no backend e no frontend: exigiriam dois ecossistemas e contratos duplicados.

## Consequências

Uma linguagem e tipos compartilháveis. A tipagem não valida dados externos em execução, por isso a validação nas bordas.
