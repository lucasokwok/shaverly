# Shaverly

Plataforma de gestão para barbearias, voltada ao gerenciamento de agendamentos, clientes e profissionais.

Projeto acadêmico em fase inicial: a barbearia já cria agendamentos em horários livres no ambiente local, ainda sem login nem publicação. Stack e arquitetura estão nos [ADRs](docs/adr/).

## Como executar

Requisitos: Node.js 24 ou superior e Docker com Compose.

```bash
npm ci
cp .env.example .env
npm run db:up
npm run db:preparar
npm run dev
```

Abra <http://localhost:5173>. A tela deve mostrar "Sistema no ar.". A porta 5432 precisa estar livre para o banco. `db:preparar` aplica as migrações e grava os dados iniciais fictícios; pode ser repetido.

Para rodar tipos, lint, testes e build, com o banco no ar:

```bash
npm run check
```

Para parar o banco: `npm run db:down`.

## Integrantes

- Lucas de Oliveira Kwok — RA 163939
- João Pedro Andrade Carneiro — RA 168806

## Documentação

- [Requisitos e decisões de produto](docs/requirements.md)
- [Contexto e termos do domínio](CONTEXT.md)
- [Visão geral da arquitetura conceitual](docs/architecture/overview.md)
- [Decisões de arquitetura (ADRs)](docs/adr/)
- [Gateways de pagamento](docs/architecture/gateways-de-pagamento.md)
- [Prioridades](docs/prioridades.md)
- [Guia das aulas](docs/guia-das-aulas.md)
- [Registro de uso de IA](docs/ai/README.md)
- [Material da apresentação](docs/apresentacao/README.md)
- [Regras para agentes de IA](AGENTS.md)

## Protótipo visual da landing page — V0.3

Na raiz do repositório, execute `python3 -m http.server 8000 --bind 127.0.0.1` e abra <http://127.0.0.1:8000/prototypes/landing-page/> para testar a abertura 3D. Não é necessário instalar dependências ou executar build. A abertura usa Three.js e GSAP/ScrollTrigger por CDN, em versões fixadas; abrir o arquivo diretamente mantém a versão estática acessível.

O protótipo utiliza HTML, CSS e JavaScript exclusivamente para validar composição, identidade visual, responsividade e a transição do bigode 3D para o SVG oficial. Não representa uma escolha de stack ou arquitetura para o produto definitivo. Veja as [instruções, verificações e limitações](prototypes/landing-page/README.md).
