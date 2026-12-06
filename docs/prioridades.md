# Prioridades

O trabalho é organizado por prioridade, sem datas por etapa. A ordem indica o que vem primeiro:

- Pode-se adiantar tarefas de qualquer prioridade.
- Uma tarefa parada por fator externo não segura as demais.
- Com falta de tempo, corta-se de baixo para cima.
- As issues são criadas quando cada mudança é planejada.

**Datas fixas:** em 06/12 não entram funcionalidades novas, apenas estabilização e material da apresentação. **Apresentação: 07/12/2026.**

## Definição de pronto

Testes passando, CI verde, merge na `main` por PR e documentação atualizada.

## 1. Fundação e agendamento — a barbearia marca um horário

- [x] Organização do repositório: regras do agente, skill, guia das aulas, templates e ADRs
- [x] Estrutura em TypeScript, Docker para o banco local e CI
- [x] `main` protegida
- [x] A barbearia cria um agendamento, da tela ao banco ([PR #25](https://github.com/lucasokwok/shaverly/pull/25))

## 2. Agenda confiável — sem horários conflitantes

- [x] Expediente, disponibilidade e conflito de horário ([PR #31](https://github.com/lucasokwok/shaverly/pull/31))
- [x] Cancelamento, conclusão e histórico ([PR #33](https://github.com/lucasokwok/shaverly/pull/33))
- [x] Reservas simultâneas do mesmo cliente ([PR #36](https://github.com/lucasokwok/shaverly/pull/36))

## 3. Acesso e publicação — sistema no ar, com login

- [x] Teste do serviço de login: Neon Auth com repasse ([issue #40](https://github.com/lucasokwok/shaverly/issues/40), [ADR 0007](adr/0007-neon-auth-com-repasse.md))
- [x] Login da equipe: dono, subconta e barbeiro ([PR #44](https://github.com/lucasokwok/shaverly/pull/44) e a tela, [issue #39](https://github.com/lucasokwok/shaverly/issues/39))
- [x] Isolamento entre barbearias com usuários autenticados ([PR #44](https://github.com/lucasokwok/shaverly/pull/44))
- [x] Publicação na Vercel com Neon, logo após o login (RD-012, [issue #46](https://github.com/lucasokwok/shaverly/issues/46))
- [x] Autoagendamento, com a conta de cliente (RD-019, [issue #56](https://github.com/lucasokwok/shaverly/issues/56): PRs [#60](https://github.com/lucasokwok/shaverly/pull/60), [#62](https://github.com/lucasokwok/shaverly/pull/62), [#63](https://github.com/lucasokwok/shaverly/pull/63), [#66](https://github.com/lucasokwok/shaverly/pull/66), [#69](https://github.com/lucasokwok/shaverly/pull/69), [#70](https://github.com/lucasokwok/shaverly/pull/70) e [#71](https://github.com/lucasokwok/shaverly/pull/71))
- [x] Busca de cliente no balcão por nome, telefone ou login, e cliente novo (RD-019, RD-022: PRs [#84](https://github.com/lucasokwok/shaverly/pull/84), [#86](https://github.com/lucasokwok/shaverly/pull/86) e [#88](https://github.com/lucasokwok/shaverly/pull/88))
- [x] Área do cliente: lista de barbearias, consulta e cancelamento (RD-017, [issue #72](https://github.com/lucasokwok/shaverly/issues/72): PRs [#73](https://github.com/lucasokwok/shaverly/pull/73) e [#74](https://github.com/lucasokwok/shaverly/pull/74))
- [x] Barbearia favorita (RD-017, [issue #89](https://github.com/lucasokwok/shaverly/issues/89))

Na falta de tempo, a favorita é cortada antes da consulta com o cancelamento, e a busca no balcão antes das duas.

## 4. Assinaturas — o cliente assina um plano

- [x] Teste de assinatura com split ([issue #26](https://github.com/lucasokwok/shaverly/issues/26)): primeira cobrança aprovada no Asaas e na Stripe ([resultados](architecture/gateways-de-pagamento.md))
- [x] Dependente no autoagendamento (RF-060, [issue #93](https://github.com/lucasokwok/shaverly/issues/93))
- [x] Planos com serviços inclusos: o dono cria e o cliente vê (RF-078 e RF-079, PRs [#96](https://github.com/lucasokwok/shaverly/pull/96) e [#98](https://github.com/lucasokwok/shaverly/pull/98), [issue #99](https://github.com/lucasokwok/shaverly/issues/99))
- [x] Assinatura com o gateway falso, da tela ao banco: pendente, ativa e em atraso (PRs [#102](https://github.com/lucasokwok/shaverly/pull/102) e [#104](https://github.com/lucasokwok/shaverly/pull/104), [issue #105](https://github.com/lucasokwok/shaverly/issues/105))
- [x] Consumo das cotas: a marca "pelo plano", o não pagamento, o aviso antes de confirmar e o saldo (RD-023, PRs [#114](https://github.com/lucasokwok/shaverly/pull/114), [#116](https://github.com/lucasokwok/shaverly/pull/116), [#118](https://github.com/lucasokwok/shaverly/pull/118), [#121](https://github.com/lucasokwok/shaverly/pull/121), [#124](https://github.com/lucasokwok/shaverly/pull/124), [#125](https://github.com/lucasokwok/shaverly/pull/125), [#127](https://github.com/lucasokwok/shaverly/pull/127) e [#128](https://github.com/lucasokwok/shaverly/pull/128))
- [x] Cancelamento da assinatura ativa, testado no site publicado com o sandbox do Asaas (RF-087, PRs [#140](https://github.com/lucasokwok/shaverly/pull/140) a [#143](https://github.com/lucasokwok/shaverly/pull/143))
- [x] Desativar e reativar planos (RF-078, [#146](https://github.com/lucasokwok/shaverly/pull/146)) e lista de assinantes (RF-088, PRs [#148](https://github.com/lucasokwok/shaverly/pull/148) e [#150](https://github.com/lucasokwok/shaverly/pull/150))
- [x] Adapter falso e adapter Asaas, com *webhook*, validado no site publicado com o sandbox (PRs [#108](https://github.com/lucasokwok/shaverly/pull/108) e [#110](https://github.com/lucasokwok/shaverly/pull/110), [issue #111](https://github.com/lucasokwok/shaverly/issues/111))

## 5. Desempenho — o barbeiro acompanha os resultados

- [x] Comissão por serviço e dashboard em tabela, por profissional e período (RD-024, PRs [#152](https://github.com/lucasokwok/shaverly/pull/152), [#153](https://github.com/lucasokwok/shaverly/pull/153), [#156](https://github.com/lucasokwok/shaverly/pull/156) e [#157](https://github.com/lucasokwok/shaverly/pull/157))
- [x] Tela do financeiro para o dono (RD-025, issue [#210](https://github.com/lucasokwok/shaverly/issues/210))
- [ ] Gráficos do dashboard (conteúdo a definir)

## 6. Complementos — o que couber, nesta ordem

- [x] Tela de serviços com comissões e vínculo com profissionais, adiantada para a comissão (RD-024, [#153](https://github.com/lucasokwok/shaverly/pull/153))
- [x] Criar e editar serviços (RD-024, [issue #160](https://github.com/lucasokwok/shaverly/issues/160))
- [x] Agendamento sem preferência de profissional e destaque (RD-026, issues [#166](https://github.com/lucasokwok/shaverly/issues/166) e [#170](https://github.com/lucasokwok/shaverly/issues/170))
- [x] Agenda dos próximos 7 dias do barbeiro, com a comissão do mês (RD-026, [issue #183](https://github.com/lucasokwok/shaverly/issues/183))
- [x] Fotos dos barbeiros e escolha do profissional pela foto (RD-026, [issue #185](https://github.com/lucasokwok/shaverly/issues/185))
- Cortados por Lucas em 05/12/2026, por falta de tempo: segundo adapter de gateway real, benefícios (regras nunca definidas) e integração com WhatsApp

## Replanejamento

**28/11/2026:** as três sprints de 3 dias foram substituídas por prioridades (RD-013). No primeiro dia, a maior parte da Sprint 1 já estava entregue, a Sprint 2 acumulava sete entregas e todo o pagamento ficava na última. O quadro de tarefas previsto no plano anterior foi descartado. O plano anterior está no [histórico do arquivo](https://github.com/lucasokwok/shaverly/commits/main/docs/sprints.md).

**30/11/2026:** a área do cliente entrou na prioridade 3, e a verificação de telefone saiu dos complementos para uma versão futura (RD-017).

**30/11/2026:** o login passou a começar pela equipe da barbearia, e o dashboard com comissão entrou depois das assinaturas (RD-018).

**05/12/2026:** a tela de serviços saiu dos complementos e veio junto da comissão, que passou a ser definida por serviço (RD-024). Criar e editar serviços é a primeira parte a cair se faltar tempo, e os gráficos ficaram para uma entrega seguinte.

## Retrospectivas

Uma curta ao concluir cada prioridade: o que funcionou, o que atrapalhou e o que muda.

### Prioridade 4 — Assinaturas (registrada em 05/12/2026)

- **Cortado:** nada da RD-023.
- **Funcionou:** as perguntas antes do código mudaram regras, como o prazo de 2h no não pagamento e a ordenação dos assinantes; a porta do gateway deixou as regras independentes do provedor; usar a tela no navegador achou defeitos que os testes não acusavam ([#134](https://github.com/lucasokwok/shaverly/pull/134)).
- **Atrapalhou:** o consumo, o cancelamento e a lista ficaram para os dois últimos dias; as telas demoraram a ser vistas no navegador; um PR empilhado entrou na branch de baixo, e não na `main` ([#131](https://github.com/lucasokwok/shaverly/pull/131)); o índice de `docs/ai/` deu conflito entre PRs paralelos; um teste de tela ficou instável.
- **Muda:** conferir a base do PR antes do merge e ver a tela no navegador antes de pedir a revisão.

### Prioridade 3 — Acesso e publicação (registrada em 04/12/2026)

- **Cortado:** a ligação da conta à ficha pelo e-mail e o e-mail na ficha do balcão, pela complexidade (RD-022).
- **Funcionou:** PRs pequenos, um comportamento por vez; detalhar os casos da ligação por e-mail antes do código evitou construí-la.
- **Atrapalhou:** o `.env` apontava para a produção, e testes gravaram lá; nomes de tabelas confusos exigiram renomear perto do fim.
- **Muda:** conferir o banco de destino antes de rodar testes ou migrações.

### Prioridade 2 — Agenda confiável (registrada em 28/11/2026)

- **Funcionou:** o banco garantiu o conflito mesmo em pedidos simultâneos; as perguntas antes do código mudaram as regras de cancelamento e conclusão.
- **Atrapalhou:** um *deadlock* só apareceu depois de o teste já ter passado; as perguntas não cobriram como desfazer um registro feito por engano.
- **Muda:** as perguntas passam a incluir como desfazer cada ação.

### Prioridade 1 — Fundação e agendamento (registrada em 28/11/2026)

- **Funcionou:** as perguntas do `/grill-me` antes do código fizeram surgir regras como dependente e telefone opcional; os testes foram escritos antes; a primeira fatia foi entregue da tela ao banco.
- **Atrapalhou:** o plano em sprints ficou desatualizado já no primeiro dia; a IA decidiu pontos sem discussão (ADR 0005, limite de nomes, textos da tela); a tela saiu sem design visual.
- **Muda:** a IA lista as escolhas que fez sozinha e pede confirmação antes do PR.
