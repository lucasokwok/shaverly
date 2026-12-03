# AGENTS.md — regras para agentes de IA

Instruções para qualquer agente (Claude Code, Codex ou outro) que trabalhe neste repositório. O `CLAUDE.md` apenas importa este arquivo.

## Projeto

Shaverly é uma plataforma de gestão para barbearias, desenvolvida em dupla para a disciplina de Engenharia de Software. **Apresentação em 07/12/2026.** O processo é avaliado tanto quanto o resultado.

## Antes de qualquer tarefa

Siga o procedimento da skill [`shaverly-fluxo`](.agents/skills/shaverly-fluxo/SKILL.md). Se o seu ambiente não carregar skills, leia o arquivo.

## Regras inegociáveis

1. Toda mudança tem uma issue, uma branch curta e um pull request. Nunca commite na `main`. A issue é criada quando a mudança é planejada, para ser executada em seguida; não crie backlog antecipado. Tamanho do PR: até 300 linhas alteradas; de 301 a 500 é alerta amarelo (tente dividir ou justifique no PR); acima de 500 é alerta vermelho (não abra o PR: divida a issue). Detalhes na skill [`shaverly-fluxo`](.agents/skills/shaverly-fluxo/SKILL.md).
2. Aprovação não é obrigatória; a revisão do outro integrante é bem-vinda. O merge é decisão de uma pessoa: o agente não aprova PRs e só faz merge quando uma pessoa pedir explicitamente, para aquele PR. Antes de abrir um PR, o agente confere se há PR do outro integrante esperando a revisão da pessoa e avisa; ela decide se revisa antes.
3. Regra de negócio começa por um teste que falha (TDD).
4. Não invente regra de negócio. Se algo não está definido, pergunte (use `/grill-me`) e registre a decisão.
5. Autorização é verificada no backend, e todo acesso a dados de gestão é limitado à barbearia do usuário.
6. Segredos e chaves ficam em variáveis de ambiente. O repositório é público.
7. Dados de cartão nunca passam pelo nosso sistema.
8. Adicione arquivos ao commit pelo nome; não use `git add -A`, `git add .` nem `git add <pasta>`, e confira o `git status` antes de commitar.
9. Não altere datas ou autoria de commits, e não declare como testado o que não foi executado.
10. Mudança relevante inclui o registro de uso de IA em [`docs/ai/`](docs/ai/README.md).
11. Altere só as linhas da tarefa. Não rode formatadores nem ferramentas que reescrevem arquivos em massa (`prettier`, `eslint --fix`, `npx` de ferramenta que o projeto não declara): o projeto não tem formatador, e o estilo de cada arquivo é seguido à mão. Se `git status` mostrar um arquivo que a tarefa não tocou, pare e avise a pessoa antes de desfazer qualquer coisa.

## Arquitetura

Monólito modular em TypeScript, com *Functional Core / Imperative Shell* e *Ports & Adapters*.

- **Núcleo:** funções puras que recebem valores e devolvem decisões. Sem banco, rede, relógio ou aleatoriedade. Testado sem mocks.
- **Casca:** HTTP, banco, relógio e gateways. Testada com testes de integração.
- **Gateway de pagamento:** o domínio conhece só a porta `GatewayDePagamento`.

Decisões e justificativas em [`docs/adr/`](docs/adr/). Mudança de arquitetura exige um ADR novo.

Stack: Fastify, React, Vite, Zod, PostgreSQL, Vitest, Playwright, npm workspaces. Hospedagem: Vercel e Neon. Docker no ambiente local.

## Idioma

- Domínio em português, sem acentos, com os termos do [`CONTEXT.md`](CONTEXT.md): `Agendamento`, `cancelarAgendamento`.
- Termos técnicos em inglês: `Repository`, `handler`.
- Commits (`feat:`, `fix:`, `test:`, `docs:`, `refactor:`, `chore:`), issues, PRs e documentos em português.

## Comandos

| Comando | O que faz |
|---|---|
| `npm ci` | Instala as dependências |
| `npm run db:up` / `npm run db:down` | Sobe ou para o PostgreSQL no Docker |
| `npm run db:preparar` | Aplica as migrações e grava os dados iniciais |
| `npm run dev` | API e frontend em modo de desenvolvimento |
| `npm run check` | Tipos, lint, testes e build (exige o banco no ar) |

O CI ([`ci.yml`](.github/workflows/ci.yml)) roda as mesmas verificações e é obrigatório para o merge.

## Estrutura

- `src/backend/nucleo/`: funções puras. O ESLint impede importar banco, HTTP, sistema ou a casca.
- `src/backend/casca/`: HTTP, banco e inicialização.
- `src/backend/testes/unidade/` (sem I/O de rede ou banco) e `testes/integracao/` (banco real).
- `src/frontend/src/`: interface React; testes ao lado do componente.

## Mapa dos documentos

| Assunto | Arquivo |
|---|---|
| Termos do domínio | [`CONTEXT.md`](CONTEXT.md) |
| Requisitos e decisões de produto | [`docs/requirements.md`](docs/requirements.md) |
| Prioridades e entregas | [`docs/prioridades.md`](docs/prioridades.md) |
| Arquitetura conceitual | [`docs/architecture/overview.md`](docs/architecture/overview.md) |
| Decisões de arquitetura | [`docs/adr/`](docs/adr/) |
| Gateways de pagamento | [`docs/architecture/gateways-de-pagamento.md`](docs/architecture/gateways-de-pagamento.md) |
| Práticas das aulas | [`docs/guia-das-aulas.md`](docs/guia-das-aulas.md) |
| Registro de uso de IA | [`docs/ai/README.md`](docs/ai/README.md) |
| Material da apresentação | [`docs/apresentacao/README.md`](docs/apresentacao/README.md) |

A landing page em `prototypes/` está pausada até o essencial ficar pronto.
