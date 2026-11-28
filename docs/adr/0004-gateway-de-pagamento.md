# ADR 0004 — Gateway de pagamento atrás de uma porta, com assinatura nativa e split

- **Data:** 28/11/2026
- **Status:** proposto, aguardando revisão no PR e o teste nos sandboxes

## Contexto

A barbearia cria planos, o cliente é cobrado todo mês no cartão de crédito e o Shaverly retém um percentual. Deve ser possível trocar de gateway.

## Decisão

- Porta `GatewayDePagamento` com `iniciarAssinatura`, `cancelarAssinatura` e `interpretarEvento` (nomes iniciais).
- A **assinatura nativa** do gateway guarda o cartão, cobra, tenta novamente e faz o split.
- O domínio guarda as regras: ativa, em atraso, carência, bloqueada e cancelada.
- Adapters: falso, Asaas e Stripe. Cada assinatura registra seu gateway.

## Alternativas

- Recorrência no domínio com cobrança avulsa por link: rejeitada, pois obrigaria o cliente a pagar manualmente.
- Recorrência no domínio com cartão salvo: mais código e variação entre provedores.
- Cada barbearia com seu próprio gateway: o split dispensa isso; a barbearia precisa apenas de uma conta recebedora.

## Consequências

- Assinaturas existentes não migram de gateway, porque o cartão fica no provedor original.
- Quem emite a cobrança assume estornos, contestações e obrigações fiscais; fora do escopo, pois tudo roda em teste.
- Se a Stripe não permitir a comissão para plataforma brasileira, entregamos Asaas e o adapter falso e registramos o motivo.
- Pesquisa e pendências: [gateways de pagamento](../architecture/gateways-de-pagamento.md).
