# Webhook do Asaas

- **Data:** 04/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#109](https://github.com/lucasokwok/shaverly/issues/109), [PR #110](https://github.com/lucasokwok/shaverly/pull/110)

## Pedido

Construir o *webhook* para publicar e validar o pagamento pelo Asaas.

## O que a IA propôs

Ligar o aviso à assinatura pelo `checkoutSession`, visto na API do sandbox; calcular o ciclo pelo vencimento da cobrança; aceitar sem efeito o que não interessa, para a fila do Asaas não pausar; levar a chave do sandbox à Vercel, alterando o ADR 0008.

## O que a equipe decidiu ou rejeitou

Lucas autorizou a construção conforme o roteiro apresentado.

## Erros ou limites da IA

Escreveu testes e implementação de uma vez; só depois conferiu que os testes novos falhavam no código anterior. O formato real do aviso ainda não foi recebido: depende da publicação. Em vencimentos no fim do mês, o fim do ciclo calculado pode diferir alguns dias do Asaas.

## Como foi verificado

Contra o código anterior, 19 testes falharam, e o arquivo de teste do gateway falso não carregou. Com a implementação, `npm run check` passou com o banco local: 347 testes no backend e 104 no frontend.

## Aula relacionada

Secure Systems Architecture: rota pública autenticada por segredo, com comparação em tempo constante.
