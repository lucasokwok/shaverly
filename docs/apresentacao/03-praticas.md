# Práticas de Engenharia de Software

Princípios e fontes no [guia das aulas](../guia-das-aulas.md). Aqui entram as evidências.

| Prática | Evidência |
|---|---|
| Descoberta de requisitos | [RD-001 em diante](../requirements.md) |
| Decisões registradas | [ADRs](../adr/) |
| Uso de IA com decisão humana | [Registro](../ai/README.md) |
| Pull request e revisão | [PR #1](https://github.com/lucasokwok/shaverly/pull/1) |
| TDD | [testes do agendamento](../../src/backend/testes/unidade/agendamento.test.ts), [issue #24](https://github.com/lucasokwok/shaverly/issues/24) |
| Integração contínua | [workflow](../../.github/workflows/ci.yml), introduzido no [PR #23](https://github.com/lucasokwok/shaverly/pull/23) |
| Fatias verticais e integração frequente | Login em dois PRs: [backend](https://github.com/lucasokwok/shaverly/pull/44) e tela ([issue #39](https://github.com/lucasokwok/shaverly/issues/39)) |
| Publicação contínua | [issue #46](https://github.com/lucasokwok/shaverly/issues/46), [ADR 0008](../adr/0008-publicacao-na-vercel.md) e [resultados](../architecture/login.md). A cada merge na `main`, a Vercel publica. |
| Segurança da cadeia de dependências | O CI recusa dependência de produção com vulnerabilidade alta ou crítica (`npm audit`) ([issue #52](https://github.com/lucasokwok/shaverly/issues/52)) |
