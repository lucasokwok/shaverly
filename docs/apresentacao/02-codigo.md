# Tour pelo código

| Decisão | Onde ver no código | Por quê |
|---|---|---|
| Núcleo puro e casca | `src/backend/nucleo/`, `src/backend/casca/` e `eslint.config.js` | [ADR 0002](../adr/0002-monolito-modular-fcis.md) |
| Troca de gateway de pagamento | a implementar | [ADR 0004](../adr/0004-gateway-de-pagamento.md) |
| Isolamento entre barbearias | `casca/repositorio.ts` e `casca/esquema.ts` | RD-005, [ADR 0005](../adr/0005-isolamento-por-barbearia.md) |
| Perfis e permissões | `nucleo/permissao.ts` e `casca/acesso.ts` | RD-018: a decisão é pura e rota sem ação declarada é recusada |
| Login delegado | `casca/autenticacao.ts` e `casca/repasse.ts` | [ADR 0007](../adr/0007-neon-auth-com-repasse.md) |
| Conflito em pedidos simultâneos | `migracoes/0002_sem_sobreposicao.sql` e `casca/repositorio.ts` | [ADR 0006](../adr/0006-conflito-garantido-no-banco.md) |
| Situações do agendamento | `nucleo/situacao.ts` e `migracoes/0006_sobreposicao_pelo_termino.sql` | RD-015, [ADR 0006](../adr/0006-conflito-garantido-no-banco.md) |
| Reservas simultâneas do cliente | `nucleo/reservas.ts` e `travarCadastro` em `casca/repositorio.ts` | RD-016, [ADR 0006](../adr/0006-conflito-garantido-no-banco.md) |
| Regra de negócio pura | `nucleo/agendamento.ts` | A decisão recebe os fatos, inclusive o relógio |
