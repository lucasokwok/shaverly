# Datas, botões de dia, filtro, gráfico, grade e landing

- **Data:** 06/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** issues #258 a #267; PR #258: a preencher no merge

## Pedido

Pacote pedido na véspera da apresentação: gráfico de barras no Dashboard, grade de agenda, landing page no app com botão no login, filtro por barbeiro, datas em dd/mm/aaaa e botões de dia no agendamento do cliente. Lucas fechou o planejamento por `/grill-me` (RD-028) e pediu que a IA abrisse as 10 issues, implementasse cada uma, fizesse os merges e o deploy.

## O que a IA propôs

- Dividir em 10 fatias, uma issue e um PR cada, para respeitar o limite de tamanho, na ordem: datas, botões de dia, filtro, agregado por dia, gráfico, landing, botão no login, `fim` na API, grade do dia e grade de 7 dias.
- **Fatia 6 (#264):** botão "Conheça o Shaverly" (link para `/sobre`, com a classe `a.botao` no visual dos botões) na tela de Login; o link "Entrar" da landing já veio na #263. Um teste novo (`Login.test.tsx`), visto falhar antes; 247 testes do frontend em 2 rodadas.
- **Fatia 7 (#265):** `fim` na agenda de 7 dias do barbeiro e no esquema do frontend (agenda do dia e da semana). A IA presumiu que a API do dia não trazia `fim`; ao ler o código viu que já trazia (o `...a` do repositório), então o teste do dia é só de regressão e o trabalho real foi a semana e o frontend. Backend: 50 arquivos, 616 testes; frontend: 247 testes em 2 rodadas; 2 arquivos de teste ganharam `fim` nos dados de exemplo.
- **Fatia 8 (#266):** alternador "Lista | Grade" na Agenda (padrão Lista; só para dono e balcão, que recebem a lista de barbeiros) e `GradeDoDia`: uma coluna por barbeiro (inclusive sem atendimento), linhas de 30 minutos, altura proporcional à duração, filtro por barbeiro mostrando só a coluna dele. Acionar um bloco seleciona o agendamento e mostra o cartão dele, com as mesmas mudanças de situação da lista (o cartão foi extraído numa função de `AgendaDoDia`). 7 testes novos, vistos falhar antes; 254 testes do frontend em 2 rodadas. A grade não foi vista numa tela real nesta fatia.
- **Fatia 9 (#267):** alternador Lista | Grade e grade de 7 dias (uma coluna por dia) em "Próximos 7 dias" do barbeiro. Para reaproveitar, a grade da fatia 8 virou `GradeDeHorarios` genérica (colunas e rótulo por parâmetro; `data-barbeiro` virou `data-coluna`) e o alternador, `AlternadorDeVisao`, compartilhado com a Agenda. 4 testes novos, vistos falhar antes; 258 testes do frontend em 2 rodadas, tipos, lint e build sem erro. Também não vista numa tela real.
- **Correção (#282), a pedido da pessoa depois de ver a produção com Playwright:** o seletor "Visão" herdava o fundo e a borda de `fieldset` e a legenda ficava colada em "Lista"; o cartão em lista aparecia abaixo da grade ao acionar um bloco; o botão "Conheça o Shaverly" mudou para o canto superior esquerdo, em verde oliva. O cartão passou para um painel flutuante com Fechar (`PainelDoAgendamento`). 3 testes ajustados e 1 novo, vistos falhar antes. A IA tinha dado as fatias 8 e 9 como entregues sem ver as telas; o erro só apareceu quando a pessoa olhou. O CSS foi conferido no site publicado, não localmente, porque o login depende da API.
- **Ajuste (#284), a pedido da pessoa:** no gráfico do barbeiro, o número de serviços concluídos do dia vai sobre a barra do dia (inclusive 0). `valorPorDia` passou a trazer `atendimentos`, o `GraficoDeBarras` ganhou `sobre` e `detalhe` e o título da barra diz, por exemplo, "01/12/2026: 2 serviços, R$ 40,00". O gráfico do dono não mudou. A pessoa pediu isto para entrar no PR #283, que já estava mergeado; foi feito num PR novo. Backend: 616 testes; frontend: 262 em 2 rodadas.
- **Erro da IA (#286):** o painel flutuante do #283 usou a classe `painel`, que já era o contêiner do layout da tela logada; a regra de posição fixa quebrou a tela de todos os perfis logados na produção. A IA só viu ao conferir o site publicado com Playwright, e deveria ter procurado o nome da classe no CSS antes de usá-la. Corrigido com a classe `painel-do-agendamento` e um teste que a fixa. Passou cerca de uma hora no ar quebrado, entre o deploy e a correção.
- **Extra (#276), pedido da pessoa durante a entrega:** foto (e inicial) maior na escolha de profissional do agendamento (6rem, 8rem no computador), sem mudar o quadro da equipe, e a estrela do destaque maior, num quadrado de fundo verde. Teste de comportamento só para a classe do avatar; o tamanho em si é CSS e não foi visto numa tela real.
- **Fatia 5 (#263):** landing em `/sobre`, estática, em `src/frontend/public/sobre/`: sem CDN, sem JavaScript e sem a abertura 3D (o `script.js` do protótipo só tinha a abertura e o aviso de rolagem), fontes e logo servidos pelo projeto, rewrite `/sobre` no `vercel.json` antes do catch-all e link "Entrar" de volta ao app. O cabeçalho foi movido para o topo.
- **Fatia 4b (#262):** `GraficoDeBarras` em SVG próprio (cores por token, valor no título de cada barra, rótulos esparsos quando há muitas barras) e a ligação com o Dashboard: o dono vê uma barra por barbeiro e o barbeiro, uma por dia (campo `dias` da fatia 4a). O gráfico só aparece com atendimentos no período.
- **Fatia 4a (#261):** `valorPorDia` no núcleo (soma por dia e zero nos dias sem atendimento, do primeiro ao último dia), o `dia` no fuso da barbearia no repositório e o campo `dias` na resposta de `/api/desempenho`. A autorização não mudou: o barbeiro continua vendo só os próprios.
- **Fatia 3 (#260):** `FiltroDeBarbeiro` ("Barbeiro: Todos") na Agenda do dia e no Histórico, filtrando no frontend pelo nome completo do barbeiro; escondido para o barbeiro e quando há menos de dois. Os nomes vêm dos serviços do catálogo.
- **Fatia 2 (#259):** os 8 botões de dia no agendamento do cliente (`BotoesDeDia`), no lugar do campo de data; o balcão manteve o campo.
- **Fatia 1 (#258):** `data.ts` com as conversões puras (`paraTexto`, `deTexto`, `mascarar`) e `CampoDeData`, um campo de texto com máscara que só avisa uma data completa e válida. Trocou o `type="date"` de "Dia", "Dia da agenda", "De" e "Até". As datas por extenso passaram a levar o ano, inclusive na confirmação de cancelamento.

## O que a equipe decidiu ou rejeitou

Lucas escolheu o campo de texto com máscara, mesmo perdendo o calendário do navegador, para garantir o formato. Aprovou a RD-028 e a atualização das decisões 1, 11 e 33 do `sistema.md`.

## Erros ou limites da IA

- Na fatia 1, uma falha isolada em `Agenda.test.tsx` ("mostra a situação e apenas as ações permitidas") apareceu uma vez e a IA a tratou como instável, depois de três rodadas verdes, sem investigar. Na fatia 2 ela voltou e a IA investigou: era um defeito do `CampoDeData`, que sincronizava o texto num `useEffect` e ficava um render atrás do dia. O defeito já estava na `main`; a fatia 2 o corrigiu (texto derivado do dia, sem efeito) e acrescentou um teste. Lição: falha intermitente em teste que passou a depender de código novo é defeito do código novo até prova em contrário.

- Nos testes do gráfico, o `toContain("R$ 200,00")` falhou porque o `Intl` separa o R$ do número com espaço não separável; a IA normalizou os espaços no teste, como os outros testes do projeto já fazem.

- Na landing, a IA usou primeiro o `logo.svg` do app, que é a versão clara e sumia no fundo linho; só a captura de tela mostrou o erro, e passou a usar a logo oficial de `assets/branding`. Um corte de CSS por `index` pegou a primeira ocorrência de `.skip-link:focus` e duplicou meia folha; foi visto pelo tamanho do arquivo e refeito.

- No teste da grade, o parâmetro com valor padrão trocava o `undefined` que simulava o barbeiro pelos barbeiros; erro do teste, corrigido com `null`.

## Como foi verificado

- Fatia 5 (#263): 4 testes (sem CDN/script, arquivos existentes por caminho absoluto, link Entrar, rewrite antes do catch-all), vistos falhar antes. Conferi a página no `vite preview` em 1280px com Chromium; o rewrite do Vercel só valida no deploy.
- Fatia 4b (#262): 7 testes novos (4 do gráfico e 3 do Dashboard), vistos falhar antes; 241 testes do frontend em 3 rodadas, tipos, lint e build sem erro. O desenho em si (proporções, rótulos) não foi visto numa tela real nesta fatia.
- Fatia 4a (#261): 3 testes de unidade da função pura e 2 de integração (dono e barbeiro), vistos falhar antes; suíte inteira do backend com banco local: 615 testes passando (os testes rodaram com `DATABASE_URL` local, pois o `.env` aponta para o Neon).
- Fatia 3 (#260): 4 testes novos (agenda, aviso sem atendimento, filtro escondido e histórico), 3 vistos falhar antes; 234 testes do frontend passando em 3 rodadas. O stub do histórico só passou depois de incluir o campo `dependente`, que o esquema do frontend exige.
- Fatia 2 (#259): `BotoesDeDia` (8 botões: hoje e os 7 seguintes, com dia da semana e dd/mm), 3 testes novos escritos antes e vistos falhar; o teste do autoagendamento passou a clicar no botão. 230 testes do frontend passando em 5 rodadas seguidas.
- Fatia 1: 17 testes novos (conversões e campo), escritos antes e vistos falhar; 226 testes do frontend passando; tipos e lint sem erro.

## Aula relacionada

Aula 4: teste de comportamento na interface, com a rede como única fronteira trocada.
