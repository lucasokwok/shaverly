# Shaverly

Plataforma de gestão para barbearias, voltada ao gerenciamento de agendamentos, clientes e profissionais.

Projeto acadêmico em fase inicial: a barbearia já cria agendamentos em horários livres no ambiente local. A equipe entra com e-mail e senha, com perfis de dono, subconta e barbeiro. O sistema está publicado em <https://shaverly.vercel.app>. Stack e arquitetura estão nos [ADRs](docs/adr/).

## Como executar

Requisitos: Node.js 24 ou superior e Docker com Compose.

```bash
npm ci
cp .env.example .env
npm run db:up
npm run db:preparar
npm run dev
```

Antes de `npm run dev`, configure o [login local](#login-local): sem `NEON_AUTH_URL`, a API não inicia.

Abra <http://localhost:5173>. A tela deve mostrar "Sistema no ar." e o formulário de login; use uma das contas do [login local](#login-local). A porta 5432 precisa estar livre para o banco. `db:preparar` aplica as migrações e grava os dados iniciais fictícios; pode ser repetido.

Para rodar tipos, lint, testes e build, com o banco no ar:

```bash
npm run check
```

Para parar o banco: `npm run db:down`.

## Login local

O login usa o Neon Auth ([ADR 0007](docs/adr/0007-neon-auth-com-repasse.md)) e exige internet. O banco continua no Docker.

1. Crie um projeto de desenvolvimento no [Neon](https://neon.com) e ative o Auth.
2. No `.env`, preencha `NEON_AUTH_URL` com a URL do Auth e as quatro senhas `SENHA_*`, com 8 ou mais caracteres.
3. Com o banco preparado, rode `npm run contas:criar`.

O comando cria ou reaproveita as contas fictícias e libera apenas aquelas em que a senha do `.env` entra:

| E-mail | Perfil | Barbearia |
|---|---|---|
| `dono@shaverly.example` | Dono, também barbeiro (Marcos) | Barbearia Exemplo |
| `balcao@shaverly.example` | Subconta | Barbearia Exemplo |
| `barbeiro@shaverly.example` | Barbeiro (Rafael) | Barbearia Exemplo |
| `dono.segunda@shaverly.example` | Dono | Segunda Barbearia Exemplo |

Para retirar o acesso de uma conta: `npm run contas:retirar -- balcao@shaverly.example`. Rodar `contas:criar` de novo o devolve.

## Publicação

O sistema roda na Vercel, com a tela e a API no mesmo endereço, e no Neon ([ADR 0008](docs/adr/0008-publicacao-na-vercel.md)). Quem publica faz uma vez:

1. No projeto do Neon que já tem o Auth (o mesmo do [login local](#login-local)), cadastre o endereço publicado em **Auth → Configuration → Domains**, com `https://` e sem barra final.
2. Na Vercel, crie **um único projeto**, importando o repositório com o diretório raiz e o *Framework Preset* "Other". O `vercel.json` separa a tela e a API, que precisam da mesma origem.
3. Em *Environment Variables*, cadastre `NEON_AUTH_URL` (a mesma do `.env`) e `DATABASE_URL` (a conexão com *pool* do Postgres desse projeto, e não a do Docker). Não cadastre as `SENHA_*`. Para assinaturas pelo sandbox do Asaas, cadastre só em *Production* `GATEWAY_DE_PAGAMENTO=asaas`, `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN` e `URL_DO_SITE`, e cadastre no Asaas o *webhook* para `/api/gateway/eventos`, com o mesmo token e os eventos de cobrança e de checkout vencido ou cancelado.
4. Do seu computador, com `DATABASE_URL` exportada no terminal com a conexão **direta** do Neon (ela vale mais que o `.env`), rode `npm run db:preparar` e `npm run contas:criar`. As contas do Auth já existem, e o comando só grava as liberações no banco da produção.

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
