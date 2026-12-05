# Convite de barbeiro por e-mail

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code (Claude Sonnet 5.5)
- **Issue / PR:** [#178](https://github.com/lucasokwok/shaverly/issues/178), PRs [#179](https://github.com/lucasokwok/shaverly/pull/179) (regra), [#180](https://github.com/lucasokwok/shaverly/pull/180) (API), [#181](https://github.com/lucasokwok/shaverly/pull/181) (aceite) e [#182](https://github.com/lucasokwok/shaverly/pull/182) (telas)

## Pedido

O dono registrar o e-mail de um barbeiro, e a conta criada com ele entrar como barbeiro. Antes do código, Lucas pediu o planejamento.

## O que a IA propôs

Criar a conta do convidado no backend, para que o acesso só vá para uma conta nova. Propôs também um botão que abrisse o programa de e-mail do dono, recusar o cadastro de cliente com e-mail convidado, dizer ao dono que o e-mail já foi usado e não dar validade ao convite.

## O que a equipe decidiu ou rejeitou

- Lucas rejeitou o botão de e-mail: o dono avisa por fora, e confia-se que o barbeiro usará o mesmo endereço.
- Aceitou as outras três propostas.
- Perguntou se o e-mail de uma conta do login não ia para o banco no Neon. A pergunta levou à conferência em `neon_auth.user`, que ele aprovou.
- Aprovou as escolhas feitas pela IA: senha de ao menos 8 caracteres; a mesma mensagem para e-mail sem convite e e-mail com conta; a recusa do cadastro direto também no repasse; "Já tem acesso ao sistema." para quem tem conta da equipe; e Enter convidando.
- Antes, escolheu esse desenho sabendo que, sem verificação de e-mail, quem souber o endereço pode criar a conta no lugar do barbeiro.

## Erros ou limites da IA

- A primeira versão conferia o e-mail só nas nossas tabelas, e a IA disse que o serviço de login não era consultado sem ter verificado que as contas dele ficam no mesmo banco.

- No planejamento anterior, a IA afirmou que o convite exigiria um serviço pago de envio de e-mail sem antes consultar o que o Neon oferece, e corrigiu depois de pesquisar.
- A criação da conta não foi conferida contra o Neon Auth real, só contra um login falso.
- Não há limite de tentativas na rota aberta do aceite.
- Se a conta for criada no login e a gravação do acesso falhar, o e-mail não pode ser reaproveitado, e o dono precisa convidar outro.

## Como foi verificado

Testes escritos antes do código e vistos falhar. `npm run check` com o banco local: 540 testes no backend e 161 no frontend. A leitura de `neon_auth.user` é testada com uma tabela de exemplo no banco local. No navegador, com banco e login locais: o e-mail do dono foi recusado; o convite ficou pendente; o cadastro de cliente com o e-mail convidado e o aceite de um e-mail sem convite foram recusados; o convidado criou a conta e viu a agenda e o dashboard; o dono passou a ver "Já tem acesso ao sistema.".

## Aula relacionada

Secure Systems Architecture: autenticação (a conta no login) e autorização (o acesso dado pelo backend) são separadas.
