# Backend do login da equipe

- **Data:** 01/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#43](https://github.com/lucasokwok/shaverly/issues/43), parte da [#39](https://github.com/lucasokwok/shaverly/issues/39) · [PR #44](https://github.com/lucasokwok/shaverly/pull/44)

## Pedido

Implementar a issue #39.

## O que a IA propôs

Dividir a #39 em três PRs. Implementou com testes primeiro o núcleo de permissões, a conferência do token, a liberação de acesso, o repasse do login e os comandos de contas.

## O que a equipe decidiu ou rejeitou

- **Rejeitou** a divisão em três PRs e escolheu dois: backend e tela.
- **Confirmou** as quatro propostas da #39: barbearia vinda da conta, permissão no núcleo, liberação ligada ao identificador da conta e rota com o perfil da sessão.
- **Pediu** o comando para retirar a liberação (RF-070).
- Perguntado sobre contas criadas por fora com e-mails da equipe, **informou** que ninguém criou.

## Escolhas feitas pela IA e confirmadas por Lucas antes do PR

- O barbeiro que tenta alterar o atendimento de um colega recebe "não encontrado" (404), como em outra barbearia.
- Respostas de recusa: 401 sem sessão válida, 403 sem liberação ou sem permissão, 503 sem as chaves públicas e 502 sem o serviço de login.
- Conta existente com outra senha não é liberada, e a liberação anterior do e-mail é mantida.
- E-mails das contas, uma variável de senha por conta, dono ligado a Marcos e barbeiro ligado a Rafael.
- Dados da segunda barbearia fictícia.
- Biblioteca `jose` para conferir o token. Emissor e público derivados do endereço do Neon Auth.
- O repasse encaminha apenas uma lista de cabeçalhos e desiste após 10 segundos.

## Erros ou limites da IA

- Até a tela de login existir, a agenda não carrega no navegador.
- Os testes automatizados do comando de contas e do repasse usam um serviço de login falso, escrito a partir das respostas observadas no [teste do Neon Auth](../architecture/login.md).
- Com todos os pedidos saindo do nosso servidor, o limite de tentativas do serviço pode valer para todos juntos. Não testado.

- Na primeira execução de `contas:criar`, Lucas recebeu `ENOTFOUND` para o endereço do Neon Auth, e o comando terminou com o erro cru. Passou a informar `login-inacessivel`.

## Como foi verificado

`npm run check` no ambiente local: 218 testes no backend, 27 no frontend, tipos, lint e build. Com o servidor no ar: saúde 200, rotas sem sessão ou com token falso 401 e `/api/auth/get-session` respondendo 200 pelo Neon Auth real. Depois, Lucas rodou `contas:criar` com sucesso, e um script conferiu entrada, token, perfis, retirada e saída pelo repasse ([resultados](../architecture/login.md)). **Não verificados:** o login pelo navegador, que depende da tela, e os agendamentos com dados reais nessas contas, pois a agenda estava vazia.

## Aula relacionada

*Secure Systems Architecture* (autorização no backend e menor privilégio); *Architectural Feedback* (testes de comportamento).
