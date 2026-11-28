# Organização do projeto

- **Data:** 28/11/2026
- **Integrante:** Lucas
- **Agente:** Claude Code (skill `grill-me`)
- **Issue / PR:** [#3](https://github.com/lucasokwok/shaverly/issues/3) · [PR #19](https://github.com/lucasokwok/shaverly/pull/19)

## Pedido

Organizar o repositório e o agente visando a entrega e a apresentação, incluindo o registro de uso de IA e a possibilidade de uma skill própria.

## O que a IA propôs

Perguntas em rodadas, com recomendação em cada uma; agente em três camadas (`AGENTS.md`, skill e travas automáticas); fluxo issue, branch, TDD, PR e revisão; guia das aulas; registro de IA por mudança.

## O que a equipe decidiu ou rejeitou

| Proposta da IA | Decisão |
|---|---|
| Pagamentos fora do MVP | **Rejeitada:** entram, como demonstração de troca de gateway |
| SQLite e hospedagem apenas local | **Revista:** hospedagem pública; PostgreSQL, Vercel, Neon e Docker local |
| Hospedar no Render | **Rejeitada:** Vercel, já usada por um integrante |
| Calendário dia a dia e controle de horas | **Rejeitados:** sprints de 3 dias, sem horas |
| Barbearia paga mensalidade ao Shaverly | **Rejeitada:** cliente assina plano da barbearia e o Shaverly retém percentual |
| Cobrança mensal por link, paga manualmente | **Rejeitada:** cobrança automática no cartão de crédito |
| Mercado Pago como segundo gateway | **Retirada pela IA:** não encontrou split em cobrança recorrente |
| Marcos de sprint no GitHub | **Rejeitados:** liberdade para adiantar trabalho |
| Aprovação obrigatória em cada PR | **Rejeitada:** atrasaria o projeto |
| Issues criadas antecipadamente para todas as sprints | **Rejeitadas e apagadas:** criar quando a mudança for planejada |

Pagar.me foi sugerida por Lucas e registrada para pesquisa futura.

## Erros ou limites da IA

- Propôs cobrança manual para facilitar a troca de gateway, sacrificando um requisito de uso.
- Recomendou o Mercado Pago antes de verificar o débito automático com split.
- Criou marcos e issues para todas as sprints, além do necessário.
- Nenhum gateway ou serviço de hospedagem foi testado; parte das informações vem de fontes de terceiros.

## Como foi verificado

Inspeção do repositório e do GitHub; leitura das 14 aulas por OCR; buscas em documentação. Escopo confirmado pelo integrante na conversa.

## Aula relacionada

*Engineering Shared Understanding*, páginas 3, 10 e 11; *Designing for Evolution*, páginas 13 e 14.
