# ADR 0005 — Banco único com escopo por barbearia

- **Data:** 28/11/2026
- **Status:** proposto, aguardando revisão no PR

## Contexto

Várias barbearias independentes usam a plataforma, e uma não pode acessar os dados da outra (RD-005). Ainda não há login.

## Decisão

- Um banco e um esquema, com `barbearia_id` em todas as tabelas de gestão.
- Toda consulta do repositório recebe a barbearia e filtra por ela.
- Chaves estrangeiras compostas com `barbearia_id` impedem ligar registros de barbearias diferentes.
- A barbearia atual é definida no servidor, por uma função que o login substituirá (RD-012).
- Migrações geradas pelo Drizzle Kit e versionadas em `src/backend/migracoes/`.

## Alternativas

- Um esquema ou banco por barbearia: mais isolamento, com migrações e conexões multiplicadas.
- *Row Level Security* do PostgreSQL: proteção adicional que pode ser avaliada junto com o login.

## Consequências

Um filtro esquecido em uma consulta nova expõe dados, por isso cada rota precisa de teste com duas barbearias.

Desde a [issue #43](https://github.com/lucasokwok/shaverly/issues/43), a barbearia vem da liberação de acesso da conta autenticada ([ADR 0007](0007-neon-auth-com-repasse.md)). A consulta dessa liberação é a única que não recebe a barbearia.
