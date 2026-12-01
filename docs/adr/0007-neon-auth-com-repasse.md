# ADR 0007 — Neon Auth com repasse pelo nosso endereço

- **Data:** 30/11/2026
- **Status:** aceito por Lucas

## Contexto

A equipe da barbearia entra com e-mail e senha (RD-018), e a equipe escolheu delegar o login ao Neon Auth. O frontend e o backend são separados. No [teste](../architecture/login.md), o acesso direto do navegador ao Neon falhou no Firefox com todos os cookies de terceiros bloqueados, e um repasse pelo nosso endereço funcionou.

## Decisão

- **Neon Auth** guarda contas e senhas e emite o token.
- O navegador acessa o serviço por `/api/auth/*`, no nosso endereço, e o **Fastify** repassa os pedidos. A mesma rota atende o ambiente local, pelo repasse `/api` do Vite, e a hospedagem.
- O backend confere assinatura, emissor, público e validade do token e consulta a liberação de acesso no nosso banco a cada pedido. A fonte das chaves públicas vem de configuração, para os testes.

## Alternativas

- Acesso direto ao Neon: falha com cookies de terceiros bloqueados.
- Regra de repasse na Vercel: sem código, mas exige uma segunda configuração no ambiente local e fica fora dos testes automatizados.
- Better Auth no nosso backend: evita o repasse, com tabelas, sessões e chave secreta sob nossa responsabilidade.
- Google direto ou Clerk: a equipe quer e-mail e senha, e o Clerk exige domínio próprio em produção.

## Consequências

- O login local exige internet e um projeto de desenvolvimento no Neon.
- O repasse leva senhas: não pode registrar o conteúdo dos pedidos e encaminha somente ao endereço configurado.
- O cadastro do serviço é aberto. Uma conta sem liberação não acessa nada.
- Um token continua válido por até 15 minutos depois de sair.
- O repasse no Fastify e na Vercel, o Safari e o limite de tentativas de login ainda não foram testados. O teste usou um servidor local descartável. Em 01/12/2026, o repasse no Fastify foi conferido por script ([resultados](../architecture/login.md)).
