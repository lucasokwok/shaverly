# Publicação e validação do Asaas

- **Data:** 04/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#111](https://github.com/lucasokwok/shaverly/issues/111), [PR #112](https://github.com/lucasokwok/shaverly/pull/112)

## Pedido

Publicar o sistema e validar o pagamento com o *webhook*.

## O que a IA propôs

Um roteiro com cópia de segurança do Neon e cuidados com o site fora do ar; publicar de uma cópia só com os arquivos versionados; testar o caminho com o Playwright.

## O que a equipe decidiu ou rejeitou

Lucas dispensou a cópia de segurança e os cuidados, por ser um projeto acadêmico sem usuários. Aplicou as migrações, cadastrou as variáveis na Vercel, cadastrou o *webhook* pelo script preparado e, depois, apagou da Vercel as variáveis que o site não usa.

## Erros ou limites da IA

O primeiro comando de cadastro do *webhook* foi barrado pela proteção de privacidade por conter um e-mail. O teste automatizado parou no reCAPTCHA do Asaas, que não foi contornado; o pagamento foi feito à mão.

## Como foi verificado

No site publicado: o Playwright criou um plano como dono, uma conta de cliente fictícia e a assinatura, até a página do Asaas. Depois do pagamento manual, Lucas viu a assinatura ativa até 04/01/2027, e a consulta ao sandbox mostrou a cobrança confirmada e o split de R$ 70,12 aguardando crédito. Cobrança vencida, cartão recusado e checkout vencido não foram testados com avisos reais; o crédito do split não foi observado.

## Aula relacionada

Architectural Feedback: o teste no ambiente publicado confirmou o que os testes locais não alcançavam.
