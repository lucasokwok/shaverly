# Nome de quem entrou no cabeçalho

- **Data:** 06/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#236](https://github.com/lucasokwok/shaverly/issues/236), [PR #237](https://github.com/lucasokwok/shaverly/pull/237)

## Pedido

Ao usar o app, João sentiu falta do nome de quem está logado.

## O que a IA propôs

`GET /api/sessao` passa a enviar o nome da pessoa e o da barbearia. O nome vem do cadastro de profissionais; para quem não é profissional, como o balcão, vem da conta de login.

## O que a equipe decidiu ou rejeitou

João pediu o nome. Com isso, volta a valer a decisão 5 de [`docs/design/sistema.md`](../design/sistema.md), que a decisão 35 (na #212) tinha suspendido só porque a API não enviava esses dados. O lugar do nome no celular, numa linha acima da barbearia, foi proposto pela IA e aguarda a confirmação de João no PR.

## Erros ou limites da IA

- A IA tinha escondido o nome também do cliente, no celular.
- Na primeira execução, cinco testes do backend passaram do limite de 5 s, com o ambiente do navegador aberto na mesma máquina. Com limite de 30 s, os 562 passaram.

## Como foi verificado

- Seis testes escritos antes e vistos falhar; depois, os 562 do backend, os 194 do frontend, tipos, lint e build.
- App com API e PostgreSQL locais, num banco descartável, com login falso local: os quatro perfis e as duas barbearias, em 390 e 1440 px, e os roteiros anteriores.
- Não verificado: se o token do Neon Auth real traz o nome da conta. Se não trouxer, quem não é profissional vê só o perfil.

## Aula relacionada

Aula 2: o uso mostrou uma falta que a comparação com o protótipo não mostrava.
