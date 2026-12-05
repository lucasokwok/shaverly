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
| Cadastrar o mesmo e-mail com outras maiúsculas (04/12/2026, [issue #77](https://github.com/lucasokwok/shaverly/issues/77)) | Recusado (422) |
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

## Repasse no Fastify e comandos (01/12/2026)

Com o código da [issue #43](https://github.com/lucasokwok/shaverly/issues/43), o banco local e as quatro contas fictícias, por um script descartável, fora do navegador:

| Teste | Resultado |
|---|---|
| `npm run contas:criar` | As quatro contas liberadas |
| Entrar por `/api/auth/sign-in/email` | 200, com o cookie de sessão repassado (7 dias) |
| Token por `/api/auth/token`, aceito pelo backend | EdDSA, 15 minutos, emissor e público iguais à origem do Neon Auth, `sub` igual ao identificador da conta |
| Perfil, catálogo e token alterado | Cada conta com o seu perfil e a sua barbearia; barbeiro sem catálogo (403); token alterado recusado (401) |
| `npm run contas:retirar`, com o mesmo token | 403 `sem-acesso`; rodar `contas:criar` de novo devolveu o acesso |
| Sair e pedir token com o cookie antigo | 401 |

**Instabilidade observada:** uma execução de `contas:criar` falhou com `ENOTFOUND`, outra deu `login-inacessivel` em três contas, e em 30 conexões seguidas 3 passaram de 10 segundos sem resposta. A causa não foi investigada.

## Tela de login no navegador (01/12/2026)

Aplicação completa em `localhost:5173` (`npm run dev`), por um script descartável com Playwright 1.65, sem interface, contra o Neon Auth de desenvolvimento ([issue #39](https://github.com/lucasokwok/shaverly/issues/39)):

| Fluxo | Chromium | Firefox bloqueando cookies de terceiros |
|---|---|---|
| Senha errada mostra a mensagem genérica | Funcionou | Funcionou |
| Entrar como dono e continuar conectado ao recarregar | Funcionou | Funcionou |
| Sair, recarregar e voltar ao login | Funcionou | Funcionou |
| Barbeiro vê só a agenda; subconta vê tudo | Funcionou | Funcionou |
| Liberação retirada com a tela aberta: volta ao login | Funcionou | Funcionou |
| Dono agenda para dois profissionais, barbeiro vê só o seu e cancela, subconta cancela o outro | Funcionou | Não repetido |

## Publicação na Vercel (01/12/2026)

Endereço `https://shaverly.vercel.app`, com o Neon do desenvolvimento e o banco da aplicação no mesmo projeto ([issue #46](https://github.com/lucasokwok/shaverly/issues/46), [ADR 0008](../adr/0008-publicacao-na-vercel.md)). Scripts descartáveis, fora do repositório:

| Teste | Resultado |
|---|---|
| Tela, rota qualquer da tela e `/api/saude` | 200, com o banco conectado |
| Rotas da barbearia sem sessão | 401 |
| Primeira configuração (`api/[...rota].js`) | **Falhou:** rotas de mais de um nível, como `/api/auth/*`, davam 404 da Vercel, e a tela mostrava "Não foi possível conferir o seu acesso." |
| Segunda configuração (`api/index.js` com reescrita de `/api/(.*)`) | Funcionou |
| Entrar, token, perfil, catálogo, token alterado e sair, nas quatro contas | Como no ambiente local |
| Rota com identificador (`/api/agendamentos/:id/situacao`) | Chega ao Fastify: 404 `agendamento-nao-encontrado` e 400 para identificador inválido |
| Origem não confiável no login | Recusada (404 sem corpo, diferente do 403 do teste inicial; não investigado) |
| Chromium e Firefox bloqueando cookies de terceiros: senha errada, entrar, recarregar, sair, perfis e segunda barbearia | Funcionou |

A região `gru1` aparece nos identificadores das respostas, então o plano aceitou a região.

**Instabilidade:** a conexão do computador de teste oscilou várias vezes, com *timeout*, inclusive até a Vercel e o GitHub. Não houve falha atribuível à publicação depois da correção.

## Conta do barbeiro convidado (05/12/2026)

Para a [issue #178](https://github.com/lucasokwok/shaverly/issues/178), a conta do convidado é criada pelo backend, em `POST /api/convites/aceite`, que chama `/sign-up/email` repassando a origem do pedido. O acesso só é gravado quando o login aceita o cadastro, o que prova que a conta é nova. O repasse recusa o cadastro direto de um e-mail convidado.

Ao convidar, o backend também lê `neon_auth.user`, a tabela de contas que o Neon Auth mantém no mesmo banco, porque uma conta pode existir só no login. Em 05/12, uma consulta de leitura em produção achou 14 contas no login, 8 delas fora das nossas tabelas. **Dependência aceita:** a tabela não é nossa, e uma mudança de formato pelo Neon quebraria o convite. No banco local e no CI ela não existe, e a conferência é pulada.

O fluxo foi conferido com um login falso, nos testes de integração e no navegador. **Não conferido contra o Neon Auth real.**

## Não testado

Safari e iOS, o repasse na Vercel, o navegador depois de 15 minutos, fim da sessão de 7 dias, limite de tentativas de login, regras de senha, credenciais e domínio de produção e limites do plano gratuito.

## Recomendação

Usar o **Neon Auth com repasse pelo nosso endereço**, sem precisar do Better Auth no backend.

- O backend confere o token e consulta a liberação de acesso a cada pedido (RD-018), o que também cobre o token que sobrevive à saída.
- O cadastro do serviço é aberto: o script criou a conta sem autorização. Sem liberação no nosso banco, uma conta não pode acessar nada.

## Decisão

Lucas aceitou em 30/11/2026: Neon Auth com repasse ([ADR 0007](../adr/0007-neon-auth-com-repasse.md)).
