# Tour pelo código

| Decisão | Onde ver no código | Por quê |
|---|---|---|
| Núcleo puro e casca | `src/backend/nucleo/`, `src/backend/casca/` e `eslint.config.js` | [ADR 0002](../adr/0002-monolito-modular-fcis.md) |
| Troca de gateway de pagamento | a implementar | [ADR 0004](../adr/0004-gateway-de-pagamento.md) |
| Isolamento entre barbearias | `casca/repositorio.ts` e `casca/esquema.ts` (sem login ainda) | RD-005, [ADR 0005](../adr/0005-isolamento-por-barbearia.md) |
| Regra de negócio pura | `nucleo/agendamento.ts` | A decisão recebe os fatos, inclusive o relógio |
