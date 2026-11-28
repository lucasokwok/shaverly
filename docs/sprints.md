# Sprints

Sprints de 3 dias. Cada uma termina com algo demonstrável, publicado e registrado. O acompanhamento fica nas issues e marcos do GitHub.

**Apresentação: 07/12/2026.**

## Definição de pronto

Testes passando, CI verde, revisão do outro integrante, merge na `main` e documentação atualizada.

## Sprint 1 — fundação e primeira fatia (28–30/11)

- Organização do repositório: regras do agente, skill, guia das aulas, templates e ADRs
- Estrutura em TypeScript, Docker para o banco local e CI
- `main` protegida e quadro de tarefas
- Teste curto de assinatura com split no Asaas e na Stripe (cerca de 2 horas cada)
- A barbearia cria um agendamento, da tela ao banco, publicado na Vercel

## Sprint 2 — regras centrais (01–03/12)

- Disponibilidade e conflito de horário
- Conta de acesso, login e autoagendamento
- Isolamento entre barbearias
- Cancelamento, conclusão e histórico

## Sprint 3 — pagamentos e fechamento (04–06/12)

- Planos da barbearia, assinatura e regras de atraso, carência e bloqueio
- Adapter falso e adapter Asaas, com *webhook*
- Segundo adapter real (Stripe), se o teste da Sprint 1 passar
- Extra: verificação de telefone com envio simulado
- 06/12: sem funcionalidades novas, apenas estabilização e material da apresentação

## Ordem de corte

1. Verificação de telefone
2. Adapter Stripe

## Retrospectivas

Preenchidas ao fim de cada sprint: o que funcionou, o que atrapalhou e o que muda.
