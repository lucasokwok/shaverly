# Comando demo:semear com as 3 barbearias da apresentação

- **Data:** 06/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#251](https://github.com/lucasokwok/shaverly/issues/251), PR a preencher

## Pedido

Montar no site real dados fictícios que pareçam reais, para a apresentação de 07/12/2026: 3 barbearias, os 4 perfis de login, o barbeiro destaque e a barbearia favorita. Lucas fechou o plano por `/grill-me` e limpou antes o banco do Neon.

## O que a IA propôs

- Dividir a Fase 2 em duas issues, porque o seed completo passaria de 500 linhas: esta (barbearias, donos, equipe, serviços, planos e destaque) e a seguinte (fichas e histórico de agendamentos).
- Dados em `nucleo/dados-da-apresentacao.ts`, com uma função pura que confere repetições e referências soltas, e o comando em `casca/semear-apresentacao.ts`, com ids fixos e `onConflictDoNothing` para rodar de novo sem duplicar.
- Senhas `<Primeironome>12345` fora do repositório, que é público: o comando lê `docs/apresentacao/credenciais-demo.local.json`, e o `.gitignore` ignora `docs/apresentacao/*.local.*`. As carteiras do Asaas (3 subcontas no sandbox, criadas pela API com dados fictícios) entram por variáveis de ambiente.

## O que a equipe decidiu ou rejeitou

Lucas aprovou o plano e as respostas Q1 a Q13 do `/grill-me`; pediu que as carteiras fossem criadas pela IA, só informadas a ele, e que o cadastro de clientes fosse feito pela interface com Playwright. A tela da conta do balcão veio antes (#249).

## Erros ou limites da IA

- A chave do Asaas no `.env` está entre aspas simples; a trava de "só sandbox" do script parou o primeiro envio por isso. Foi corrigido na leitura, e a trava continua.
- Uma falha de rede (timeout de conexão) interrompeu a criação das carteiras na segunda. A IA registrou a primeira e retomou só as duas que faltavam, para não duplicar.
- A primeira consulta de conferência usou um padrão de id errado e voltou vazia; a segunda, por nome, mostrou os dados.
- O `.env` apontava para o Neon: os testes do backend e o seed local foram rodados com `DATABASE_URL` local explícita.

## Como foi verificado

- 7 testes de unidade escritos antes e vistos falhar; tipos e lint sem erro.
- O comando rodou duas vezes no banco local: 3 barbearias, com 4, 2 e 1 profissionais, 8, 5 e 3 serviços, 2, 1 e 0 planos, carteira nas três, destaque Rafael Souza com prioridade ligada e um acesso de dono por barbearia, sem duplicar na segunda rodada.
- Não verificado: a entrada pelo site com as contas dos donos (será conferida no Playwright).

## Aula relacionada

Aula 3: os dados e a conferência ficam no núcleo puro; o banco e o login, na casca.
