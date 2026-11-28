# Decisões, dificuldades e aprendizados

| Data | Situação | O que fizemos | Aprendizado |
|---|---|---|---|
| 27/11 | O PR #2 entrou sem revisão | Protegemos a `main` para exigir PR; a aprovação obrigatória foi descartada para não atrasar | O processo precisa caber no prazo da equipe |
| 28/11 | Queríamos trocar de gateway sem perder cobrança automática | Assinatura nativa atrás de uma porta ([ADR 0004](../adr/0004-gateway-de-pagamento.md)) | Facilitar a arquitetura não pode piorar o uso; cada abstração tem um limite |
| 28/11 | O Asaas recusou subcontas para conta de pessoa física; na Stripe a comissão funcionou no teste ([resultados](../architecture/gateways-de-pagamento.md)) | Adiamos o Asaas até a aprovação da conta | Testar o fornecedor cedo deixa tempo para reagir |
| 28/11 | Um teste de concorrência passava e depois falhou por *deadlock* no banco | Reproduzimos com mais repetições e travamos a gravação por profissional ([ADR 0006](../adr/0006-conflito-garantido-no-banco.md)) | Teste de concorrência precisa de repetições suficientes; passar uma vez não basta |

Mais exemplos no [registro de IA](../ai/README.md).
