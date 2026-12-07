# Shaverly — Identidade visual nas telas do sistema

> Decidido pelo João em 05/12/2026, por `/grill-me` (Q1 a Q27) e no teste do protótipo, a partir do painel de demonstração do [protótipo da landing page](../../prototypes/landing-page/index.html). Aplica a [paleta](colors.md), as [cores operacionais](operational-colors.md) e a [tipografia](typography.md) ao sistema.

## Entregas

As telas são desenhadas primeiro num **protótipo estático** ([`prototypes/sistema/`](../../prototypes/sistema/index.html)), com dados fictícios. Como as funcionalidades ainda mudam, o app só recebe o visual quando elas estabilizarem (João, 05/12/2026).

| Fatia | Conteúdo | Issue |
|---|---|---|
| 1. Protótipo da equipe | Entrar e agenda do dono: menu, cabeçalho, novo agendamento, cartões e selos | [#119](https://github.com/lucasokwok/shaverly/issues/119) |
| 2. Histórico e planos do dono | Consulta pelo telefone, histórico em cartões, planos em cartões e o formulário de novo plano | [#130](https://github.com/lucasokwok/shaverly/issues/130) |
| 3. Área do cliente, parte 1 | Escolha da barbearia, agendar com o aviso do plano e meus agendamentos | [#135](https://github.com/lucasokwok/shaverly/issues/135) |
| 4. Área do cliente, parte 2 | Planos, minha assinatura, saldo das cotas e pagamento simulado | [#137](https://github.com/lucasokwok/shaverly/issues/137) |
| 5. Telas menores | Criar conta, completar cadastro, subconta, barbeiro e sistema indisponível | [#138](https://github.com/lucasokwok/shaverly/issues/138) |
| 6. Aplicação no app | O visual do protótipo nos componentes React | Em partes, em 06/12 (decisão 21): identidade e entrada em [#218](https://github.com/lucasokwok/shaverly/issues/218); menu em [#219](https://github.com/lucasokwok/shaverly/issues/219); cartões em [#222](https://github.com/lucasokwok/shaverly/issues/222) e [#224](https://github.com/lucasokwok/shaverly/issues/224); escolhas do agendamento em [#226](https://github.com/lucasokwok/shaverly/issues/226) e [#227](https://github.com/lucasokwok/shaverly/issues/227); menu do cliente em [#230](https://github.com/lucasokwok/shaverly/issues/230); planos e assinatura em [#232](https://github.com/lucasokwok/shaverly/issues/232); dashboard, financeiro e assinantes em [#234](https://github.com/lucasokwok/shaverly/issues/234); nome no cabeçalho em [#236](https://github.com/lucasokwok/shaverly/issues/236); serviços em [#239](https://github.com/lucasokwok/shaverly/issues/239); barbeiros e sem preferência em [#238](https://github.com/lucasokwok/shaverly/issues/238) |
| 7. Interação da equipe | Entrar por perfil, novo agendamento, situações, histórico e novo plano funcionando com dados fictícios | [#149](https://github.com/lucasokwok/shaverly/issues/149) |
| 8. Interação do cliente | Escolha da barbearia, favorita, agendar, cancelar e os estados da assinatura | [#155](https://github.com/lucasokwok/shaverly/issues/155) |

## Decisões

1. **Escopo:** o sistema adota o painel do protótipo. A animação 3D do bigode segue pausada; a landing page entra em `/sobre`, sem a abertura 3D (RD-028).
2. **Telas de entrada** (login, criar conta, completar dados): fundo Linho, logo oficial centralizada, formulário num cartão branco estreito e o slogan "Seu negócio no ritmo certo." em Paytone One.
3. **Menu da equipe:** lateral, branco, com a logo; o item atual em Oliva Ação com texto Linho. Dono: Agenda · Histórico · Planos. Subconta: Agenda · Histórico, com o histórico na moldura da subconta. Barbeiro: só a Agenda, sem menu lateral.
4. **Novo agendamento:** um botão no cabeçalho da Agenda abre o formulário acima da lista; ao salvar, fecha e a lista se atualiza.
5. **Cabeçalho:** nome da pessoa e botão Sair (secundário) à direita; para a equipe, o nome da barbearia como legenda.
6. **Área do cliente:** a mesma moldura. Primeiro, a escolha da barbearia em cartões; depois o menu Agendar · Meus agendamentos · Planos (este só se houver planos), com "Voltar às barbearias" e o botão da favorita, como no app.
7. **Navegação:** a seção atual fica no estado do React, sem rotas na URL; ao recarregar, volta à primeira seção.
8. **Celular** (abaixo de 760px): o menu vira uma faixa horizontal no topo, rolável.
9. **Aviso do sistema:** aparece só quando há problema (sem banco ou sem servidor), como faixa `critical`.
10. **Selos de situação**, sempre com o texto: agendado `neutral`, concluído `success`, falta `serious`, cancelado (por qualquer motivo) `critical`. Assinatura: pendente `info`, ativa `success`, em atraso `warning`, cancelada `neutral`.
11. **Agenda do dia:** lista por horário, sem grade por profissional. Cada agendamento é um cartão com faixa à esquerda (Oliva Ação quando agendado; a cor da situação nos demais), horário, cliente, serviço · profissional, selo e ações. A grade (alternador "Lista | Grade") entra pela RD-028.
12. **Fontes e logo:** arquivos dentro do projeto, sem CDN; o protótipo usa as fontes da landing page e o SVG oficial, e o app receberá cópias em `src/frontend/public/`. A logo usa o filtro provisório do protótipo sobre fundo claro.
13. **Registro:** decisões visuais ficam neste arquivo, não em RDs.
14. **Botões:** principal (Oliva Ação) para a ação que conclui a tarefa; secundário (contorno) para navegar ou desfazer; destrutivo (contorno `critical`) para cancelar ou marcar falta. Na confirmação de cancelamento, o botão que confirma fica preenchido em `critical`.
15. **Avisos:** erros em faixa `critical-soft`; avisos informativos em `warning-soft`; sucesso em `success-soft`. Sempre perto do que os causou. Nenhum texto novo.
16. **Evidência:** capturas antes e depois em [`docs/apresentacao/01-demo.md`](../apresentacao/01-demo.md).
17. **Novo plano:** o formulário abre por um botão, como o novo agendamento, em vez de ficar sempre aberto.
18. **Escala de fontes** (preenche a pendência de [`typography.md`](typography.md)): título da página em Paytone One, 1,5rem; título de seção em Inter 600, 1,0625rem; texto em 1rem; detalhes em 0,875rem; legendas em 0,8125rem; selos em 0,75rem.
19. **Avisos do plano ao agendar:** "sai pelo plano" em `success-soft`; "será avulso" e "pagamento em atraso" em `warning-soft`.
20. **Barbearia favorita:** na escolha, a favorita se distingue só pela faixa Oliva Ação no topo do cartão, sem texto novo.
21. **Aplicação no app:** em 06/12, depois do congelamento das funcionalidades, como estabilização, combinada com o Lucas.
22. **Protótipo interativo:** os botões funcionam com dados fictícios: novo agendamento, concluir, falta, cancelar com confirmação e desfazer, histórico e novo plano na equipe; escolha da barbearia, agendar, cancelar e os estados da assinatura no cliente; criar conta e completar cadastro na entrada.
23. **Entrar no protótipo:** `dono@`, `subconta@`, `barbeiro@` e `cliente@exemplo.com`, com qualquer senha, levam à tela do perfil. Os e-mails aparecem só na faixa do mostruário, fora do sistema; outro e-mail mostra o erro do app.
24. **Dados do protótipo:** ficam só na memória da página; recarregar volta ao início, como uma demonstração que recomeça.
25. **Prioridade:** o protótipo interativo vem em dois PRs (equipe e cliente) antes da fatia 6, desde que ela continue em 06/12; se o tempo apertar, a fatia 6 vem primeiro.
26. **Dia do novo agendamento:** escolhido num calendário, como o "Dia da agenda", em vez de uma lista de dias; fora dos próximos 7 dias, aparece a mensagem do app (João, ao testar o protótipo).
27. **Editar um agendamento:** o protótipo não tem edição, como o app; para mudar algo, cancela-se e agenda-se de novo. Uma função que o app não tem faria a demonstração prometer o que o sistema não entrega (João, 05/12/2026).
28. **Aparelho principal** (decisões 28 a 34 por `/grill-me` com Lucas, 05/12/2026): cliente e barbeiro são desenhados primeiro para o celular (390 px); dono e balcão (a subconta), primeiro para o computador (1440 px). Todas as telas continuam utilizáveis no outro tamanho.
29. **Navegação no celular** (muda as decisões 3 e 8 para cliente e barbeiro): barra fixa embaixo. Cliente: Agendar · Meus agendamentos · Planos. Barbeiro: Agenda · Próximos 7 dias · Dashboard.
30. **Menu no computador** (completa a decisão 3): dono com Agenda · Histórico · Dashboard · Barbeiros (com foto, convite e "Sem preferência") · Serviços · Planos (com Assinantes); balcão com Agenda · Histórico.
31. **Cliente no celular:** topo com o nome da barbearia, "Voltar às barbearias" e o botão da favorita. Agendar numa só página, na ordem serviço, profissional (grade de fotos, "Sem preferência" primeiro), calendário e horários (grade de botões). Barbearias, planos e agendamentos em cartões de largura total.
32. **Barbeiro no celular:** na Agenda, cartões do dia com botões grandes; em Próximos 7 dias, a comissão do mês em destaque e uma lista por dia; no Dashboard, o período e os próprios números em indicadores empilhados.
33. **Telas de gestão no computador:** Dashboard do dono com os totais em indicadores e a tabela por profissional, com o gráfico de barras da RD-028 (uma barra por barbeiro para o dono, uma por dia para o barbeiro); Serviços e Assinantes em tabela; Barbeiros com um cartão por pessoa, com foto, convite e escala.
34. **Organização do protótipo:** o `index.html` guarda os fluxos clicáveis; as telas novas ficam em `dono.html`, `balcao.html`, `barbeiro.html` e `cliente.html`, e os elementos em [`componentes.html`](../../prototypes/sistema/componentes.html), todos só em HTML e CSS. A identidade das decisões anteriores se mantém, e as telas cobrem o que o app faz, sem função nova.
36. **Escolhas da aplicação no app** (propostas pela IA, aceitas por João em 06/12/2026): no celular, o selo fica na linha do horário, para um texto longo não espremer o cartão; no histórico, o dependente aparece nos detalhes, não no título; nos próximos 7 dias, o dia vazio é uma linha discreta; ao trocar de seção, o que foi digitado continua lá. Ficam também os textos do Financeiro: "Escolha um período de até 366 dias.", "(mensalidades: … · avulsos: …)" e "(assinaturas: …)". A 35 está na [#212](https://github.com/lucasokwok/shaverly/issues/212).

## Como o protótipo funciona

- [`estilo.css`](../../prototypes/sistema/estilo.css) importa os [tokens](tokens.css) e define as classes que o app vai reaproveitar: `painel`, `menu`, `cabecalho`, `campo`, `botao` (`principal`, `destrutivo`), `aviso`, `agendamento` e `selo`.
- Cada tela é uma seção, e a faixa do mostruário, fora do sistema, troca de tela pelo `#` da URL, sem JavaScript. Os cliques nas telas ficam em [`interacao.js`](../../prototypes/sistema/interacao.js), que guarda os dados fictícios na memória e desenha as agendas, o histórico e os planos, e em [`cliente.js`](../../prototypes/sistema/cliente.js), que usa os mesmos dados na área do cliente: o que o cliente agenda aparece na agenda da equipe. Os Planos do cliente são uma só tela, que passa pelos estados da assinatura ao clicar. Ela tem quatro abas de perfil (Dono, Subconta, Barbeiro e Cliente): a aba do perfil da tela aberta fica marcada, e abaixo dela aparecem só as telas desse perfil. As telas de antes do login (Entrar, Sem banco e Criar conta) ficam à parte, à direita. Os menus de dentro das telas só levam a telas do mesmo perfil, como no app.
- [`elementos.css`](../../prototypes/sistema/elementos.css) acrescenta a escolha de profissional e de horário, a tabela, os indicadores, a barra inferior e os estados, vistos em [`componentes.html`](../../prototypes/sistema/componentes.html).
- Os textos seguem os do app (`textos.ts` e componentes), para a aplicação ser direta.
