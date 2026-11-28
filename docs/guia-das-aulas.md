# Guia das aulas — do princípio à prática no Shaverly

> Síntese nas palavras da equipe, feita com apoio de IA a partir do texto extraído por OCR dos slides. O material original não é versionado. Diagramas podem ter se perdido na extração: revise antes de citar.

Os números indicam a página do slide. A coluna **Prática** é o compromisso do projeto; a evidência fica em [`apresentacao/`](apresentacao/README.md).

## Aula 1 — Software as a Product

| Princípio | Prática no Shaverly |
|---|---|
| Software evolui; estimativa é hipótese (2, 3) | Escopo com ordem de corte e retrospectivas |
| Lotes pequenos dão feedback cedo (5, 10) | PRs pequenos, integrados ao longo do dia |
| Entrega só vale se gerar resultado (8) | Cada prioridade entrega algo demonstrável |
| Não construir o que não é necessário (12) | Lista explícita do que está fora do escopo |
| Agilidade exige excelência técnica (13, 14) | Testes e CI desde a primeira fatia |

## Aula 2 — Software Engineering Evolution

| Princípio | Prática no Shaverly |
|---|---|
| Cada camada acumula sobre a anterior (12) | Testes, padrões, DDD e CI junto com IA |
| A IA reduz o custo de produzir, e agentes já implementam funcionalidades (14, 15) | Agente com regras explícitas e revisão humana |

## Aula 3 — Beyond the Code Factory

| Princípio | Prática no Shaverly |
|---|---|
| Trabalho começa no problema e no comportamento (2) | Issues descrevem comportamento |
| Backlog priorizado por valor, risco e aprendizado (3) | Prioridades revistas e teste dos gateways antecipado |
| História é início de conversa (4) | `/grill-me` antes do código |
| Fatiar na vertical (5) | Fatia da tela ao banco |
| Limitar trabalho em andamento (7, 8) | Terminar e revisar antes de começar outra |
| Definição de pronto (12) | Registrada em [prioridades](prioridades.md) |

## Aula 4 — High Performance Git

| Princípio | Prática no Shaverly |
|---|---|
| Commit coerente que explica o porquê (4, 5) | Mensagens convencionais e commits pequenos |
| PR é espaço de discussão (8) | Modelo de PR |
| Revisão de design, testes, complexidade e legibilidade (9) | Revisão do outro integrante quando possível, sem bloquear o merge |
| Branches curtas, integração em torno da `main` (10–12) | Uma branch por issue |
| Separar integrar de lançar com *feature flags* (13) | Usar se algo incompleto precisar entrar |
| O histórico é a memória da equipe (14) | Merge sem squash |

## Aulas 5 e 6 — Designing for Evolution e The Architecture of Change

| Princípio | Prática no Shaverly |
|---|---|
| Passa nos testes, sem duplicar conhecimento, expressa intenção, mínimo de elementos (A5: 4) | Critério de revisão |
| Nomes são contexto para pessoas e IA (A5: 5) | Linguagem do `CONTEXT.md` no código |
| Alta coesão, baixo acoplamento (A5: 6) | Módulos por domínio |
| Abstração precisa baratear uma mudança (A5: 8) | Porta de pagamento, porque a troca é esperada |
| Não prever o futuro nem fechá-lo (A5: 9) | Pagar.me registrada, sem código antecipado |
| Princípios viram restrições executáveis (A5: 13) | `AGENTS.md`, testes e CI |
| Regras não dependem de tecnologia (A6: 4, 5) | Núcleo puro |
| Dificuldade de testar revela acoplamento (A6: 7) | Rever desenho quando faltar teste sem mock |
| Monólito primeiro (A6: 9–11) | Monólito modular |

## Functional Core, Imperative Shell e Decoupling Decisions and Effects

| Princípio | Prática no Shaverly |
|---|---|
| O núcleo decide, a casca executa (FCIS: 5, 15) | Estrutura das regras |
| Decisões como valores (Decoupling: 6, 7, 9) | Tipos como `DecisaoDeAgendamento` |
| Sanduíche de I/O quando faltam dados no meio (Decoupling: 8) | Casca busca, núcleo decide, casca grava |
| Testes do núcleo sem mocks (Decoupling: 10) | Maior parte dos testes |
| Sinais de alerta: retorno vazio, assíncrono ou `try/catch` na regra (FCIS: 11) | Roteiro de revisão |

## Engineering Shared Understanding

| Princípio | Prática no Shaverly |
|---|---|
| Descobrir antes de especificar (3) | `/grill-me` |
| Critérios de aceitação executáveis (6) | Dado / Quando / Então nas issues |
| Linguagem ubíqua (8) | `CONTEXT.md` |
| Plausível não é correto (10) | O agente não inventa regras |
| A IA pergunta, a equipe decide (11) | Registro das decisões |
| `CONTEXT.md` e ADRs (12) | Já adotados |
| Fatias completas (13) | Issues verticais |

## The Architecture of Feedback e Architectural Feedback

| Princípio | Prática no Shaverly |
|---|---|
| Feedback rápido custa menos (Feedback: 3, 4) | TDD local e CI por PR |
| CI é integrar com frequência (Feedback: 5, 6) | Build quebrado tem prioridade |
| Deploy é diferente de lançamento (Feedback: 9) | Publicação contínua |
| Mudanças de banco em passos compatíveis (Feedback: 11) | Migrações sem passo destrutivo único |
| Métricas DORA (Feedback: 12) | Possível evidência a partir do histórico |
| Testar comportamento, não implementação (Testes: 4, 11) | Evitar excesso de mocks |
| Separar testes sem I/O e com I/O (Testes: 6, 8) | Duas suítes |
| *Stubs* e *mocks* têm papéis diferentes (Testes: 10) | Dublês só nas fronteiras |
| TDD é ferramenta de design (Testes: 14) | Red, green, refactor |

## Engineering in Production

| Princípio | Prática no Shaverly |
|---|---|
| Testes não garantem produção (2) | Publicar cedo |
| Logs, métricas e rastros (4, 14) | Logs estruturados em eventos importantes, como *webhooks* |
| Pronto inclui observar e recuperar (15) | Saber reverter um deploy |
| *Postmortem* sem culpados (12) | Dificuldades registradas sem apontar pessoas |

## Secure Systems Architecture

| Princípio | Prática no Shaverly |
|---|---|
| Menor privilégio, camadas, negar por padrão (3) | Falhar fechado |
| Autenticação não é autorização (4, 5) | Verificação de propriedade no backend |
| Segredos fora do histórico (6) | Variáveis de ambiente |
| Validar entrada e parametrizar consultas (7) | Zod e consultas parametrizadas |
| Verificação automática de dependências (9, 14) | Auditoria no CI ou Dependabot |
| Requisitos de qualidade verificáveis (13) | Critérios concretos nas issues |

## Software Engineering at Scale

| Princípio | Prática no Shaverly |
|---|---|
| Repositório não é arquitetura (4) | Monorepo com monólito modular |
| Build reproduzível (6) | Lockfile e CI |
| Experiência de desenvolvimento (8) | Ambiente local com poucos comandos |
| Documentar uso, arquitetura, decisões e operação (9) | README, visão geral e ADRs |
| Governança com verificações automáticas e ADRs (10) | CI e proteção da `main` |
