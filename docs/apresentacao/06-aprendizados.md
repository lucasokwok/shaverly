# Decisões, dificuldades e aprendizados

| Data | Situação | O que fizemos | Aprendizado |
|---|---|---|---|
| 27/11 | O PR #2 entrou sem revisão | Protegemos a `main` para exigir PR; a aprovação obrigatória foi descartada para não atrasar | O processo precisa caber no prazo da equipe |
| 28/11 | Queríamos trocar de gateway sem perder cobrança automática | Assinatura nativa atrás de uma porta ([ADR 0004](../adr/0004-gateway-de-pagamento.md)) | Facilitar a arquitetura não pode piorar o uso; cada abstração tem um limite |
| 28/11 | O Asaas recusou subcontas para conta de pessoa física; na Stripe a comissão funcionou no teste ([resultados](../architecture/gateways-de-pagamento.md)) | Adiamos o Asaas até a aprovação da conta | Testar o fornecedor cedo deixa tempo para reagir |
| 29/11 | No Asaas, a situação da conta dizia aprovada, mas os dados comerciais seguiam pendentes e a subconta era recusada | Aprovamos pelo endpoint do sandbox, habilitamos o split e pagamos a assinatura dividida ([resultados](../architecture/gateways-de-pagamento.md)) | Só o teste de ponta a ponta revela exigências da conta e diferenças em relação à documentação |
| 28/11 | Um teste de concorrência passava e depois falhou por *deadlock* no banco | Reproduzimos com mais repetições e travamos a gravação por profissional ([ADR 0006](../adr/0006-conflito-garantido-no-banco.md)) | Teste de concorrência precisa de repetições suficientes; passar uma vez não basta |
| 01/12 | A função da API passou na simulação local, mas as rotas com mais de um nível deram 404 na Vercel | Troquei o arquivo `api/[...rota].js` por `api/index.js` com uma reescrita ([ADR 0008](../adr/0008-publicacao-na-vercel.md)) | A simulação local não reproduz o roteamento da hospedagem; só o deploy real mostrou, e publicar cedo deixou tempo para corrigir |
| 02/12 | Comparando com as aulas, vimos PRs de milhares de linhas (#23 com +5.424, #25 com +4.573, #33 com +3.726), difíceis de revisar | Regra no fluxo dos agentes: até 300 linhas, alerta amarelo até 500 e divisão obrigatória acima disso ([issue #54](https://github.com/lucasokwok/shaverly/issues/54)) | Lotes pequenos não acontecem sozinhos quando a IA gera código rápido: o limite precisa estar escrito onde o agente lê |

Mais exemplos no [registro de IA](../ai/README.md).
