# Demo do software

## Endereço publicado

<https://shaverly.vercel.app> ([issue #46](https://github.com/lucasokwok/shaverly/issues/46)). Contas fictícias do README. Exige internet.

## Roteiro (preencher quando cada fluxo funcionar)

| Fluxo | Regra demonstrada | Dados de apoio | PR |
|---|---|---|---|
| Agendar para telefone novo e depois para um dependente | Telefone identifica o cadastro; dependente fica sob o responsável (RD-009) | `npm run db:preparar` | #25 |
| Agendar sem telefone | Aviso e nenhum cadastro (RD-009) | os mesmos | #25 |
| Trocar o serviço e o dia | Só profissionais vinculados; só horários livres (RD-010, RD-014) | os mesmos | #25 |
| Disputar o mesmo horário em duas abas | A segunda é recusada e a lista se atualiza (RD-014) | os mesmos | #31 |
| Cancelar um agendamento, confirmar e desfazer | O horário volta a ser oferecido (RD-015) | os mesmos | #33 |
| Registrar falta, concluir e consultar o histórico | Ações conforme o momento; dependente no histórico do responsável (RD-015) | um agendamento já iniciado | #33 |
| Marcar o titular duas vezes no mesmo horário e confirmar para um dependente | Uma reserva por vez para o titular e até 4 por cadastro (RD-016) | os mesmos | #36 |

| Entrar com senha errada e depois como dono | Mensagem genérica, sem revelar contas (RD-018) | `npm run contas:criar` | #39 |
| Entrar como barbeiro | Só a própria agenda, com telefone | as mesmas contas | #39 |
| Retirar a liberação da subconta com a tela aberta | O pedido seguinte volta ao login (`npm run contas:retirar`) | as mesmas contas | #39 |
| Entrar como dono da segunda barbearia | Nada da primeira aparece | as mesmas contas | #39 |
| Buscar um cliente por trecho do nome e cadastrar quem não é encontrado | Busca só na barbearia; telefone identifica a ficha (RD-019, RD-022) | os mesmos | #84, #86, #88 |
| Como cliente, agendar para si e para um dependente no mesmo horário | O dependente fica na ficha do titular (RF-048, RF-060) | uma conta de cliente | #93 |
| Como dono, criar um plano com cotas para o titular e os dependentes | Só o dono cria; a lista sai do menor para o maior preço (RF-078, RF-079) | `npm run contas:criar` | #97 |
| Como cliente, ver os planos na barbearia escolhida | Só os planos daquela barbearia (RD-023) | um plano criado pelo dono | #99 |
| Como cliente, assinar um plano, recusar e depois aprovar o pagamento simulado | Só o evento do gateway ativa; nenhum cartão passa pelo sistema (RF-082) | um plano criado pelo dono; `GATEWAY_DE_PAGAMENTO=falso` | #105 |
| No site publicado, assinar um plano, pagar na página do Asaas e ver a assinatura ativa | Só o aviso do gateway ativa; o cartão fica no Asaas; 90% do líquido vai para a barbearia (RF-081, RF-082) | um plano criado pelo dono; uma conta de cliente sem assinatura; cartão de teste | #110, #111 |
| Como cliente assinante, agendar, ver "Este agendamento está incluso no plano." e o saldo diminuir | Aviso antes de confirmar e cota por titular e dependentes (RF-084, RF-085) | uma assinatura ativa | #125, #128, #134 |
| Cancelar a assinatura no site e mostrar no painel do Asaas que a cobrança mensal sumiu | O saldo vale até o fim do ciclo pago; sem cobrança futura (RF-087) | uma conta de cliente nova, para assinar ao vivo | #140 a #143 |
| Com o pagamento simulado, recusar a próxima cobrança | Prazo de 2h, "Cancelado por falta de pagamento" e "pelo plano · não pago" (RF-086) | sistema local; um agendamento depois do fim do ciclo | #118, #121 |
| Como dono, desativar um plano e ver os assinantes, ordenando pelo vencimento | O plano sai de venda sem afetar quem assina (RF-078, RF-088) | uma assinatura | #146, #150 |
| Como dono, definir as comissões de um serviço e consultar o dashboard por período | Comissão do avulso e do plano; o barbeiro só vê a própria (RD-024) | atendimentos já concluídos e comissões acima de zero | #153, #157 |
| Como dono, criar e editar serviços pela tela | Só o dono cria; a comissão do serviço fica no cadastro (RD-024) | `npm run demo:semear` | #161, #162 |
| Como cliente, agendar sem preferência de profissional, e como dono escolher o destaque | O sistema escolhe o profissional pelo critério; o destaque só tem prioridade se o dono ligar "Priorizar o destaque" (RD-026) | `npm run demo:semear` | #167 a #169, #172, #173 |
| Como dono, cadastrar um barbeiro com escala e foto, e convidar outro por e-mail | Escala semanal, foto no quadro de escolha e convite que o convidado aceita criando a conta (RD-026) | `npm run demo:semear` | #175 a #177, #179 a #182, #189, #190 |
| Como barbeiro, ver a agenda dos próximos 7 dias | Só a própria agenda | a conta do Rafael Souza | #184 |
| Como dono, gerar a conta do balcão na aba Preferências | E-mail e senha aparecem uma única vez (RD-027) | a conta de um dono | #245, #246, #250 |
| Como dono, abrir o financeiro | Recebidos, a receber, atraso e comissões por barbeiro (RD-025) | assinaturas e atendimentos do `demo:semear` | #165, #211 |
| Escolher o dia pelos 8 botões e digitar datas em dd/mm/aaaa | Todos os campos de data usam o mesmo formato | uma conta de cliente | #268, #269 |
| Deixar a Agenda aberta e ver um agendamento novo aparecer sozinho | A Agenda se atualiza para dono e barbeiro | duas abas | #244 |
| Filtrar a Agenda e o Histórico por barbeiro | O dono e o balcão filtram por profissional (aparece com 2 ou mais barbeiros); o barbeiro já vê só os próprios | `npm run demo:semear` | #270 |

## Dados da demonstração

`npm run demo:semear` cria 3 barbearias fictícias, equipe, planos, clientes, assinaturas e cerca de 2,6 mil agendamentos ([#252](https://github.com/lucasokwok/shaverly/pull/252), [#256](https://github.com/lucasokwok/shaverly/pull/256), [#257](https://github.com/lucasokwok/shaverly/pull/257)). As contas e senhas ficam em `docs/apresentacao/credenciais-demo.local.md`, que o git ignora.

O login exige internet.

## Plano B

O que mostrar se a internet, a hospedagem ou um sandbox falhar.

| Falha | O que mostrar |
|---|---|
| Sandbox do Asaas ou *webhook* | O sistema local com `GATEWAY_DE_PAGAMENTO=falso` (exige internet para o login) e o [resultado do teste de 04/12](../architecture/gateways-de-pagamento.md) |
| Hospedagem | O sistema local (`npm run db:up`, `npm run db:preparar`, `npm run dev`), que ainda exige internet para o login |
| Internet | `npm run check` com o banco local, que usa um login de teste, e o código |

O pagamento na página do Asaas tem reCAPTCHA: é feito à mão.
