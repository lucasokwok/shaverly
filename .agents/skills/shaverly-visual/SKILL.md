---
name: shaverly-visual
description: "Padrão visual das telas do Shaverly. Use ao criar, estilizar ou revisar qualquer tela, componente React ou CSS do sistema, e ao levar o visual do protótipo para o app."
---

# Padrão visual do Shaverly

Esta skill aponta para as fontes e dá o passo a passo. Ela não cria decisão visual: se algo aqui divergir dos documentos, valem os documentos.

## Fontes, em ordem de precedência

1. [`docs/design/sistema.md`](../../../docs/design/sistema.md): decisões numeradas das telas. Uma decisão posterior pode mudar uma anterior (a 29 muda a 3 e a 8 para cliente e barbeiro). Leia todas antes de começar.
2. [`docs/design/tokens.css`](../../../docs/design/tokens.css): todas as cores.
3. [`operational-colors.md`](../../../docs/design/operational-colors.md), [`typography.md`](../../../docs/design/typography.md) e [`colors.md`](../../../docs/design/colors.md): regras gerais. Onde divergirem de `sistema.md`, vale `sistema.md` (ex.: botão destrutivo em contorno, decisão 14).
4. [`prototypes/sistema/`](../../../prototypes/sistema/README.md): a referência visual de cada tela.

Skills genéricas (`frontend-design`, `web-design-guidelines` e as de React) ajudam na execução, mas não mudam paleta, fontes, textos ou decisões já tomadas.

## Onde ver cada tela

| Perfil | Referência | Desenhar primeiro para |
|---|---|---|
| Entrada e fluxos clicáveis | `index.html` | os dois tamanhos |
| Dono | `dono.html` | computador, 1440 px |
| Balcão (subconta) | `balcao.html` | computador, 1440 px |
| Barbeiro | `barbeiro.html` | celular, 390 px |
| Cliente | `cliente.html` | celular, 390 px |
| Elementos e estados | `componentes.html` | os dois tamanhos |

## Classes a reaproveitar

Procure aqui antes de criar uma classe. A definição está em `estilo.css` e `elementos.css`, no protótipo.

| Uso | Classes |
|---|---|
| Moldura | `painel`, `menu`, `cabecalho`, `conteudo`, `barra`; no celular, `celular` e `barra-inferior` |
| Entrada | `entrada`, `cartao`, `slogan` |
| Formulário | `formulario`, `campo`, `marcar`, `grade`, `acoes`, `erro-do-campo` |
| Escolhas | `escolhas`, `opcoes` (`horarios`), `opcao`, `avatar` |
| Botões | `botao` com `principal`, `destrutivo`, `confirmar` ou `pequeno` |
| Mensagens | `aviso` com `erro`, `atencao` ou `sucesso`; `estado`; `nota` |
| Listas e cartões | `lista`, `agendamento`, `selo`, `plano`, `barbearia`, `assinatura`, `saldo` |
| Gestão | `tabela` dentro de `rolagem`, `indicadores`, `indicador`, `quadros` |

As classes `mostruario`, `abas`, `aba`, `grupo`, `dica` e `tela` são da faixa de demonstração e não vão para o app.

## Regras que mais se esquecem

- Cor só por token (`var(--...)`), nunca em hexadecimal no componente. Oliva indica ação ou seleção; sucesso é `success`.
- Situação sempre com texto, nunca só com cor.
- Nenhum texto novo: use os de `textos.ts` e dos componentes.
- Nenhuma função nova: a tela mostra só o que o app faz. Na dúvida, pergunte com `/grill-me` e registre em `sistema.md`.
- Fontes e logo em arquivos do projeto, sem CDN. A logo é o SVG oficial, nunca texto.
- Sem biblioteca de interface ou framework de CSS sem decisão da equipe.

## Levar uma tela para o app

1. Siga a skill `shaverly-fluxo` (issue, branch curta, tamanho do PR).
2. Abra a tela do protótipo e o componente em `src/frontend/src/`. O app manda no comportamento; o protótipo, na aparência.
3. Aplique classes e a estrutura mínima. Preserve rótulos, papéis (`role`) e textos: os testes e os leitores de tela dependem deles.
4. Se um teste falhar, descubra o que mudou no comportamento antes de mexer no teste.

## Conferir antes de entregar

- [ ] Tela vista em 390 px e 1440 px, sem rolagem horizontal da página.
- [ ] Estados vistos: carregando, vazio, erro, sucesso e desabilitado, quando existirem.
- [ ] Uso só pelo teclado, com foco visível.
- [ ] Comparada com a tela do protótipo.
- [ ] `npm run check` passando.
- [ ] Capturas de antes e depois em `docs/apresentacao/01-demo.md` (decisão 16).

Informe o que não foi conferido.
