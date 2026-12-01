# Login — teste do Neon Auth

> Documento vivo. Testado em 30/11/2026 ([issue #40](https://github.com/lucasokwok/shaverly/issues/40)), em um projeto de desenvolvimento no Neon (região `sa-east-1`), com conta fictícia e scripts descartáveis, fora do repositório.

## Pergunta

O Neon Auth atende ao login da equipe (RD-018) com frontend e backend separados e o banco local no Docker?

## Resultados

| Teste | Resultado |
|---|---|
| Criar conta por script, pela rota pública de cadastro, e entrar sem verificar e-mail (domínio `.example`) | Funcionou |
| Senha errada | Recusada (401) |
| Cadastrar o mesmo e-mail de novo | Recusado (422) |
| Pedido sem origem ou de origem não confiável | Recusado (403) |
| Fastify conferir assinatura (EdDSA), emissor, público e validade | Token válido aceito; alterado e ausente recusados |
| Validade do token | 15 minutos; após 16, o antigo foi recusado (`ERR_JWT_EXPIRED`) |
| Mesma sessão depois de 16 minutos (script, fora do navegador) | Entregou um token novo, aceito |
| Sessão | Cookie `HttpOnly`, `Secure`, `SameSite=None`, `Partitioned`, com 7 dias |
| Sair | A sessão é encerrada; um token já emitido continua aceito até expirar |

### Navegadores, sem interface, em `localhost:5173`

| Navegador | Acesso direto ao Neon | Com repasse pelo nosso endereço |
|---|---|---|
| Chromium 158, padrão | Sessão mantida ao recarregar | Sessão mantida |
| Chromium 158, com `--test-third-party-cookie-phaseout` ou `--block-third-party-cookies` | Sessão mantida (não conferimos o efeito dessas opções) | Não repetido |
| Firefox (Playwright 1.65), padrão | Sessão mantida | Não repetido |
| Firefox bloqueando todos os cookies de terceiros | **Falhou:** o login responde 200, mas não há sessão | **Sessão mantida** |

O repasse foi um servidor local que encaminha `/auth/*` ao Neon, levando `Origin` e cookies e devolvendo `set-cookie` e o token.

## Não testado

Safari e iOS, o repasse no Vite, no Fastify e na Vercel, recarga no navegador depois de 15 minutos, fim da sessão de 7 dias, limite de tentativas de login, regras de senha, credenciais e domínio de produção e limites do plano gratuito.

## Recomendação

Usar o **Neon Auth com repasse pelo nosso endereço**, sem precisar do Better Auth no backend.

- O backend confere o token e consulta a liberação de acesso a cada pedido (RD-018), o que também cobre o token que sobrevive à saída.
- O cadastro do serviço é aberto: o script criou a conta sem autorização. Sem liberação no nosso banco, uma conta não pode acessar nada.

## Decisão

Lucas aceitou em 30/11/2026: Neon Auth com repasse ([ADR 0007](../adr/0007-neon-auth-com-repasse.md)).
