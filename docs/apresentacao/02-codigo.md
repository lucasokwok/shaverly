# Tour pelo código

| Decisão | Onde ver no código | Por quê |
|---|---|---|
| Núcleo puro e casca | `src/backend/nucleo/`, `src/backend/casca/` e `eslint.config.js` | [ADR 0002](../adr/0002-monolito-modular-fcis.md) |
| Troca de gateway de pagamento | `nucleo/gateway-de-pagamento.ts` (a porta), `casca/gateway-asaas.ts` e `casca/gateway-falso.ts` (os adapters) e `testes/unidade/contrato-do-gateway.ts` | [ADR 0004](../adr/0004-gateway-de-pagamento.md): o domínio conhece só a porta e os dois adapters passam pelo mesmo contrato |
| Planos, assinatura e cobrança | `nucleo/plano.ts`, `nucleo/assinatura.ts`, `nucleo/proxima-cobranca.ts` e `casca/rotas-de-assinatura.ts` | Só o aviso do gateway ativa a assinatura; o cartão nunca passa pelo sistema |
| Cotas do plano | `nucleo/cota.ts` | Cota por titular e dependentes, decidida por função pura |
| Comissão, desempenho e financeiro | `nucleo/desempenho.ts`, `nucleo/financeiro.ts` e `casca/rotas-do-financeiro.ts` | RD-024 e RD-025: o barbeiro só vê a própria comissão |
| Sem preferência e destaque | `nucleo/sem-preferencia.ts` | RD-026: o critério de escolha do profissional é puro |
| Conta do balcão | `nucleo/conta-do-balcao.ts` e `casca/rotas-da-conta-do-balcao.ts` | RD-027 |
| Isolamento entre barbearias | `casca/repositorio.ts` e `casca/esquema.ts` | RD-005, [ADR 0005](../adr/0005-isolamento-por-barbearia.md) |
| Perfis e permissões | `nucleo/permissao.ts` e `casca/acesso.ts` | RD-018: a decisão é pura e rota sem ação declarada é recusada |
| Login delegado | `casca/autenticacao.ts` e `casca/repasse.ts` | [ADR 0007](../adr/0007-neon-auth-com-repasse.md) |
| Conflito em pedidos simultâneos | `migracoes/0002_sem_sobreposicao.sql` e `casca/repositorio.ts` | [ADR 0006](../adr/0006-conflito-garantido-no-banco.md) |
| Situações do agendamento | `nucleo/situacao.ts` e `migracoes/0006_sobreposicao_pelo_termino.sql` | RD-015, [ADR 0006](../adr/0006-conflito-garantido-no-banco.md) |
| Reservas simultâneas do cliente | `nucleo/reservas.ts` e `travarCadastro` em `casca/repositorio.ts` | RD-016, [ADR 0006](../adr/0006-conflito-garantido-no-banco.md) |
| Regra de negócio pura | `nucleo/agendamento.ts` | A decisão recebe os fatos, inclusive o relógio |
