# Testes automatizados

Há testes do núcleo, da API com banco real e das telas. O protótipo da landing tem [verificações de navegador](../../prototypes/landing-page/README.md).

| Tipo | O que protege | Como executar | Exemplo para mostrar |
|---|---|---|---|
| Núcleo, sem I/O | Decisões puras | `npm test` | `testes/unidade/saude.test.ts` |
| Restrição de arquitetura | Núcleo sem banco, HTTP, relógio ou acaso | `npm test` | `testes/unidade/fronteira-do-nucleo.test.ts` |
| Integração | API com PostgreSQL real e banco fora do ar | `npm run db:up && npm test` | `testes/integracao/saude.test.ts` |
| Regra de negócio | Telefone, dependente, vínculo e horário futuro | `npm test` | `testes/unidade/agendamento.test.ts` |
| Isolamento | Uma barbearia não usa nem vê dados de outra | `npm run db:up && npm test` | `testes/integracao/agendamentos.test.ts` |
| Disponibilidade | Expediente, sobreposição, limite de 7 dias | `npm test` | `testes/unidade/disponibilidade.test.ts` |
| Concorrência | Um só agendamento por horário | `npm run db:up && npm test` | `testes/integracao/agendamentos.test.ts` |
| Situações | O que pode mudar e quando; horário liberado | `npm test` | `testes/unidade/situacao.test.ts` |
| Interface | Mensagens e fluxo de agendamento | `npm test` | `src/frontend/src/App.test.tsx` |
| Acesso | Token recusado, conta sem liberação e cada perfil em cada rota | `npm run db:up && npm test` | `testes/integracao/acesso.test.ts` |
| Login na tela | Entrar, sair, sessão expirada, liberação retirada e telas por perfil | `npm test` | `src/frontend/src/App.test.tsx` |
| Conta de cliente | Nome e telefone obrigatórios, e-mail e telefone únicos com resposta genérica, equipe fora e cliente sem acesso às rotas da equipe | `npm run db:up && npm test` | `testes/integracao/clientes.test.ts` |
| Autoagendamento | Só o cliente usa; barbearias, catálogo e horários; agendar para si, ligação ao cadastro do balcão sem trocar o nome, sobreposição recusada | `npm run db:up && npm test` | `testes/integracao/autoagendamento.test.ts`, `src/frontend/src/Autoagendamento.test.tsx` |
| Área do cliente | Próximos e histórico só da barbearia, inclusive do balcão e de dependentes; cancelar só antes do início, só o próprio, com confirmação; agenda mostra "Cancelado pelo cliente" e, se a barbearia refaz, o cancelamento passa a ser dela | `npm run db:up && npm test` | `testes/unidade/area-do-cliente.test.ts`, `testes/integracao/autoagendamento.test.ts`, `src/frontend/src/Autoagendamento.test.tsx`, `src/frontend/src/Agenda.test.tsx` |
| Busca no balcão e cliente novo | Trecho sem maiúsculas e acentos, campos combinados, só a própria barbearia, barbeiro recusado e telefone repetido sem alterar a ficha | `npm run db:up && npm test` | `testes/unidade/busca.test.ts`, `testes/integracao/busca.test.ts`, `src/frontend/src/Agenda.test.tsx` |
| Barbearia favorita | Uma por conta, abre ao entrar, pode ser trocada ou removida; equipe recusada | `npm run db:up && npm test` | `testes/integracao/autoagendamento.test.ts`, `src/frontend/src/Autoagendamento.test.tsx` |
| Planos e assinatura | Só o dono cria planos; só o evento do gateway ativa a assinatura; cancelamento e plano desativado | `npm run db:up && npm test` | `testes/unidade/plano.test.ts`, `testes/unidade/assinatura.test.ts`, `testes/integracao/planos.test.ts`, `testes/integracao/assinaturas.test.ts` |
| Cotas | Cota por titular e dependentes, saldo, aviso de não pago | `npm run db:up && npm test` | `testes/unidade/cota.test.ts`, `testes/integracao/cotas.test.ts` |
| Comissão, dashboard e financeiro | Comissão do avulso e do plano; o barbeiro só vê a própria; recebidos, a receber e atraso | `npm run db:up && npm test` | `testes/unidade/desempenho.test.ts`, `testes/unidade/financeiro.test.ts`, `src/frontend/src/Dashboard.test.tsx`, `src/frontend/src/Financeiro.test.tsx` |
| Sem preferência, barbeiros, convites e fotos | Critério do profissional, escala, convite por e-mail e foto | `npm run db:up && npm test` | `testes/unidade/sem-preferencia.test.ts`, `testes/integracao/barbeiros.test.ts`, `testes/integracao/convites.test.ts`, `testes/integracao/fotos.test.ts` |
| Conta do balcão | Só o dono gera; a senha aparece uma vez | `npm run db:up && npm test` | `testes/unidade/conta-do-balcao.test.ts`, `testes/integracao/conta-do-balcao.test.ts`, `src/frontend/src/ContaDoBalcao.test.tsx` |
| Datas, botões de dia e filtro | Formato dd/mm/aaaa, 8 botões de dia e filtro por barbeiro | `npm test` | `src/frontend/src/CampoDeData.test.tsx`, `src/frontend/src/BotoesDeDia.test.tsx`, `src/frontend/src/FiltroDeBarbeiro.test.tsx` |
| Contrato dos gateways | O mesmo conjunto de testes passa pelo adapter Asaas e pelo falso: inicia a assinatura, cancela e encerra a cobrança mensal | `npm test` | `testes/unidade/contrato-do-gateway.ts`, `testes/unidade/gateway-asaas.test.ts`, `testes/unidade/gateway-falso.test.ts` |
| Ponta a ponta | Ainda não há teste automatizado de navegador; o fluxo completo foi feito à mão no site publicado e no sandbox do Asaas | roteiro de [01-demo.md](01-demo.md) | |

## Para mostrar ao vivo

Um ciclo em que o teste falhou antes da implementação, ou um defeito pego por teste. Exemplo: sem a restrição no banco, o teste de pedidos simultâneos recebe duas confirmações (`[201, 201]`). Repetido muitas vezes, o mesmo teste revelou um *deadlock* que gerava erro 500.
