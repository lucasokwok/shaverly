# ADR 0002 — Monólito modular com Functional Core / Imperative Shell

- **Data:** 28/11/2026
- **Status:** proposto, aguardando revisão no PR

## Contexto

O valor do projeto está nas regras (disponibilidade, conflito, histórico, assinaturas), que precisam de testes rápidos e confiáveis.

## Decisão

Uma única aplicação dividida em módulos de domínio. Regras em funções puras que devolvem decisões; HTTP, banco, relógio e gateways nas bordas. Dependências externas relevantes ficam atrás de portas (*Ports & Adapters*).

## Alternativas

- Microsserviços: custo de rede e operação sem necessidade (Aula 6, páginas 9 e 11).
- Camadas com regras acopladas ao banco: testes lentos e dependentes de mocks.

## Consequências

Regras testáveis sem infraestrutura. Exige disciplina para o núcleo não importar nada da casca.
