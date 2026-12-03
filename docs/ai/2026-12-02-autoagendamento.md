# Planejamento do autoagendamento

- **Data:** 02/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#56](https://github.com/lucasokwok/shaverly/issues/56) · [PR #57](https://github.com/lucasokwok/shaverly/pull/57)

## Pedido

Seguir o `shaverly-fluxo` e pegar o próximo item de `docs/prioridades.md`: o autoagendamento com a conta de cliente. Como o cadastro e o login do cliente não estavam definidos (RD-017), o fluxo levou ao `/grill-me`.

## O que a IA propôs

Sete rodadas de perguntas, cada uma com uma recomendação, e uma primeira fatia enxuta pelo prazo: conta de cliente e agendamento para si, ligado ao cadastro da barbearia pelo telefone, deixando dependente, área do cliente e "sem preferência" para os itens já previstos.

## O que a equipe decidiu ou rejeitou

- **Decidiu** que João toma as decisões e Lucas revisa no PR da documentação.
- **Mudou** a criação da conta: nome e telefone entram no próprio cadastro, não depois; sem eles, agenda-se pelo balcão.
- **Mudou** a identificação: o cliente tem chave própria, e telefone e e-mail são únicos, mas não são chaves; o telefone poderá ser trocado.
- **Acrescentou** o e-mail à ligação automática, que só acontece com o login do próprio cliente.
- **Criou** a busca no balcão por nome, telefone e login, filtrada enquanto se digita, com escolha por clique e cadastro de novo cliente com nome e e-mail e/ou telefone. Ela substitui o começo pelo telefone.
- **Acrescentou** a busca na base completa quando a da barbearia não acha ninguém, com dados revelados só após aprovação do cliente, para impedir que uma barbearia obtenha dados de clientes de outra. A IA propôs exigir telefone ou e-mail completo e mascarar o nome; João aceitou deixá-la para depois da área do cliente.
- **Definiu** que a busca ignora maiúsculas, acentos e caracteres especiais. A IA havia proposto manter os acentos.
- **Considerou** permitir conta só com nome e telefone e voltou atrás ao saber que o login por telefone exige envio de código: o e-mail é obrigatório.
- **Aceitou**, já ao começar o código, o risco de a conferência antecipada revelar se um e-mail ou telefone tem conta, com resposta genérica, depois de a IA apontar a enumeração (aula 12).
- **Aceitou** que conta sem liberação e sem dados de cliente vá à tela de completar os dados, mudando a RF-067.
- **Deixou** para um futuro próximo a equipe usando a mesma conta como cliente.
- **Aceitou** as demais recomendações: escopo da fatia, lista de barbearias, regras de horário e reserva, telefone de uma só conta, prioridade do telefone sobre o e-mail na ligação, busca restrita à barbearia, uma tela de login para todos os perfis e recuperação do cadastro que falha no meio.

## Escolhas feitas pela IA e confirmadas por João antes do PR

- A numeração e a redação das regras (RF-071 a RF-077).
- O termo **Ligação** no `CONTEXT.md` e a troca de "identificado pelo telefone" por "com chave própria" na definição de cadastro de cliente.
- Na falta de tempo, a busca no balcão é cortada antes da favorita e da consulta com o cancelamento.

## Erros ou limites da IA

- A primeira formulação da ligação usava só o telefone e tratava a busca do balcão como lista por semelhança; João reformulou as duas.
- A pergunta sobre substituir o começo pelo telefone (Q19) não foi entendida e precisou ser refeita com exemplo.
- A IA deixou para João perceber que conta "só com nome e telefone" conflitava com o login por e-mail, até levantar o limite técnico na rodada seguinte.

## Como foi verificado

Mudança só de documentação; nenhum código foi alterado. As decisões foram repetidas a João em um resumo, que ele confirmou antes do registro.

## Aula relacionada

*Engineering Shared Understanding* (`/grill-me` antes do código, critérios Dado/Quando/Então e fora de escopo explícito); *Secure Systems Architecture* (menor privilégio e autorização no backend); *Beyond the Code Factory* (fatia vertical pequena).
