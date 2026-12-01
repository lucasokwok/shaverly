# Área do cliente e resolução da Q-007

- **Data:** 30/11/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#37](https://github.com/lucasokwok/shaverly/issues/37) · [PR #38](https://github.com/lucasokwok/shaverly/pull/38)

## Pedido

Lucas perguntou se a Q-007 continuava pendente e pediu um `/grill-me` para decidi-la. No meio das perguntas, pediu que a IA verificasse se a Neon oferece verificação de telefone no plano gratuito.

## O que a IA propôs

Perguntas em rodadas, com uma recomendação em cada. Pesquisou a documentação da Neon: o Auth tem verificação por telefone, mas não envia o SMS, exige provedor próprio acionado por *webhook* e não cadastra só pelo telefone; as páginas do plugin e de planos não declaram a disponibilidade dele no plano gratuito. Nada disso foi testado.

## O que a equipe decidiu ou rejeitou

- **Aceitou** a visão separada por barbearia.
- **Mudou** a lista para todas as barbearias cadastradas e **acrescentou** a favorita.
- **Reviu** a própria decisão de deixar a consulta fora do MVP e incluiu tudo.
- **Pediu** verificação no cadastro e, depois da pesquisa, a **adiou** para uma versão futura.
- **Rejeitou** mostrar só os agendamentos criados pela conta e a consulta somente leitura.
- **Rejeitou** limitar o uso a dados fictícios e aceitou o risco com clientes reais (RD-017).
- **Aceitou** as demais recomendações.

## Erros ou limites da IA

- Recomendou deixar a consulta e a favorita fora do MVP, e a equipe decidiu o contrário.
- A pergunta sobre dependentes previa ocultar nos avisos as reservas que a conta não criou. Com a decisão de mostrar todo o cadastro, a ressalva perdeu o sentido e não entrou na RD-017.
- O impacto da área do cliente no prazo e a LGPD não foram analisados.

## Como foi verificado

Mudança só de documentação. Foram conferidas as referências à Q-007 e às regras alteradas. Nenhum código foi alterado, e a área do cliente não está implementada.

## Aula relacionada

*Engineering Shared Understanding* (perguntas antes do código); *Secure Systems Architecture* (autorização, propriedade do recurso e risco registrado).
