# ADR 0006 — Conflito de horário decidido no núcleo e garantido no banco

- **Data:** 28/11/2026
- **Status:** proposto, aguardando revisão no PR

## Contexto

Dois pedidos simultâneos podem consultar a agenda antes de qualquer um gravar, e ambos seriam aceitos (RD-014).

## Decisão

- O núcleo puro calcula os horários livres e explica a recusa.
- O PostgreSQL impede a sobreposição com uma restrição de exclusão por profissional, sobre o intervalo `[inicio, fim)`, usando a extensão `btree_gist`.
- Antes de gravar, a transação trava a linha do profissional (`FOR NO KEY UPDATE`), uma gravação por vez. Sem a trava, o teste de concorrência mostrou *deadlock* (`40P01`) na restrição.
- O repositório traduz a violação (código `23P01`) na mesma recusa de horário ocupado.

## Alternativas

- Apenas travar a linha do profissional: depende de todo caminho de gravação lembrar da trava.
- Apenas a restrição: pedidos simultâneos podem terminar em erro por *deadlock*.
- Tratar o *deadlock* como horário ocupado: não há garantia de que o outro pedido foi gravado.
- Transações serializáveis: exigem repetir transações em caso de falha.

## Consequências

- A regra de sobreposição existe em dois lugares e os testes cobrem ambos.
- O banco precisa permitir a extensão `btree_gist`; no Neon isso ainda precisa ser conferido na publicação.
- O cancelamento terá de retirar os agendamentos cancelados da restrição.

## Atualização — 28/11/2026 (RD-015)

- A restrição passou a considerar só agendamentos agendados e concluídos. Quem foi concluído antes do fim ocupa apenas até o término, guardado em `terminado_em` para sobreviver a trocas de resultado.
- A mudança de situação usa a mesma trava por profissional: o agendamento é relido, o núcleo decide e o banco recusa a sobreposição.
- A regra do horário ocupado está em `nucleo/situacao.ts` e na migração `0006`; os testes cobrem as duas.

## Atualização — 30/11/2026 (RD-016)

- As regras de reservas simultâneas do cliente ficam no núcleo (`nucleo/reservas.ts`), sem restrição no banco: o limite de 4 não pode ser expresso por uma restrição de exclusão.
- A gravação e a mudança de situação travam o cadastro do cliente (`FOR NO KEY UPDATE` ou a trava do *upsert*), sempre depois da trava do profissional, e repetem a conferência dentro da transação.
- Consequência: todo novo caminho de gravação precisa usar a trava. Os testes de pedidos simultâneos cobrem os dois existentes.
- A regra do titular poderia ter uma restrição no banco, mas ela falharia com as reservas anteriores à regra, que permanecem.
