# Sprints

Sprints de 3 dias, como entrega mínima de referência. Pode-se adiantar trabalho de sprints seguintes a qualquer momento. As issues são criadas quando cada mudança é planejada.

**Apresentação: 07/12/2026.**

## Definição de pronto

Testes passando, CI verde, merge na `main` por PR e documentação atualizada.

## Sprint 1 — fundação e primeira fatia (28–30/11)

- Organização do repositório: regras do agente, skill, guia das aulas, templates e ADRs
- Estrutura em TypeScript, Docker para o banco local e CI
- `main` protegida e quadro de tarefas
- Teste curto de assinatura com split no Asaas e na Stripe (cerca de 2 horas cada)
- A barbearia cria um agendamento, da tela ao banco, funcionando localmente e no CI (a publicação foi para a Sprint 2 porque nada vai para a internet sem login, RD-012)

## Sprint 2 — regras centrais (01–03/12)

- Disponibilidade e conflito de horário
- Conta de acesso, login e autoagendamento
- Publicação na Vercel com Neon, logo após o login
- Tela de serviços e vínculo com profissionais
- Isolamento entre barbearias
- Cancelamento, conclusão e histórico
- Agendamento sem preferência de profissional, depois de disponibilidade e conflito

## Sprint 3 — pagamentos e fechamento (04–06/12)

- Planos da barbearia, assinatura e regras de atraso, carência e bloqueio
- Adapter falso e adapter Asaas, com *webhook*
- Segundo adapter real (Stripe), se o teste da Sprint 1 passar
- Extra: verificação de telefone com envio simulado
- 06/12: sem funcionalidades novas, apenas estabilização e material da apresentação

## Ordem de corte

1. Agendamento sem preferência e destaque
2. Verificação de telefone
3. Adapter Stripe
4. Tela de serviços

## Retrospectivas

Preenchidas ao fim de cada sprint: o que funcionou, o que atrapalhou e o que muda.
