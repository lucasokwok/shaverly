# Navegação, planos e acessibilidade do protótipo

- **Data:** 06/12/2026
- **Integrante:** João
- **Agente:** Claude Code
- **Issue / PR:** [#209](https://github.com/lucasokwok/shaverly/issues/209)

## Pedido

O mesmo do [agendamento clicável](2026-12-06-prototipo-agendamento.md): refatorar o protótipo com as skills novas depois da varredura. Esta é a segunda parte.

## O que a IA propôs

- Menus completos do dono e do barbeiro, com links para as telas estáticas, e a barra inferior no celular.
- Planos clicáveis: desativar, reativar, cotas de todos os serviços e assinantes.
- Pontos da skill `web-design-guidelines`: alvos de toque de 44 px no celular, título principal nas telas de entrada, área segura na barra inferior e botão de arquivo no padrão visual.
- Correções nas telas estáticas: o mês atual vai até o dia 31, os planos seguem o preço, o dia do balcão é um calendário e os dados fictícios não se contradizem.

## O que a equipe decidiu ou rejeitou

Nenhuma decisão visual nova: valem as decisões 22 a 34 e os textos já usados no app e no protótipo.

## Erros ou limites da IA

- Dashboard, Barbeiros, Serviços e Próximos 7 dias abrem telas sem cliques. Ao voltar delas, os dados criados nas telas clicáveis recomeçam.
- No protótipo, todos os assinantes vencem no mesmo dia, então a ordem por vencimento não muda a lista.

## Como foi verificado

Testes de cliques num Chrome controlado por script, sem falhas: abas (19 verificações), equipe (48) e cliente (41). Uma auditoria por script em 390 e 1440 px, em todas as telas, não achou rolagem horizontal, campo sem rótulo nem alvo menor que 44 px no celular. Nenhum arquivo de `src/` mudou.

## Aula relacionada

Aula 12: qualidade conferida por critérios, não só pela aparência.
