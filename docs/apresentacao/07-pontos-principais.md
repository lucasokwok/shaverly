# Pontos principais da apresentação

Roteiro de conteúdo para montar os slides. Cada ponto traz o que dizer e onde está a evidência. Só consta o que existe no repositório, ou está marcado como relato.

**Nos slides, não cite números** de ADR, RD, PR ou issue. Eles aparecem aqui só para você achar a evidência.

## 1. Abertura: o problema e a dor

**A apresentação começa aqui, antes de qualquer tecnologia.** A origem é a experiência de quem usa barbearia (relato do Lucas e do João: o repositório não tem pesquisa de mercado, então apresente como vivência, não como dado).

- **O cenário:** as barbearias já têm aplicativos, mas os que a dupla usa são ruins e faltam funcionalidades.
- **A dor, em uma história:** o Lucas tem plano na barbearia dele, e o app **controla** as cotas, mas **comunica mal**. Ao confirmar o agendamento, a tela mostra o valor como se fosse avulso. Só depois de confirmar, se houver cota, o preço é zerado. Em nenhum momento o app diz quantas cotas ainda restam. Um dia o Lucas não percebeu que o valor tinha continuado como avulso (ou seja, não havia cota) e só descobriu ao chegar na barbearia, onde teve que pagar um corte avulso.
- **Uma segunda dor:** na barbearia do Lucas nenhum plano inclui **dependentes**.
- **O que isso significa:** o problema não é falta de controle, é falta de **clareza no momento da decisão**. O cliente confirma sem saber se aquilo sai pelo plano, e a surpresa vem depois, na hora de pagar.

**Como o Shaverly responde (cada resposta vira um ponto do roteiro):**

| A dor | A resposta no produto |
|---|---|
| Confirma mostrando preço de avulso, e só depois o preço muda | Antes de confirmar, a tela diz "Este agendamento está incluso no plano." ou que será avulso, com preço e motivo (sem saldo, serviço fora do plano, fora do ciclo ou pagamento em atraso), sem clique extra |
| Não sei quantas cotas ainda tenho | O saldo do ciclo aparece para o cliente em "Minha assinatura", e para a equipe ao escolher o cliente, separado entre titular e dependentes |
| O plano não inclui dependentes | A cota tem uma parte para o titular e outra para os dependentes, definidas por quem cria o plano |

**Frase para fechar o slide:** "A gente não construiu mais um app de agenda. Construímos a clareza do plano, que era o que faltava."

**Cuidado:** não diga que os outros aplicativos não controlam cotas. O que o Lucas usa controla, mas comunica mal. Fale só dos **que vocês usam**, não de todos.

## 2. Desenvolvimento por feature, em fatias

**Sim, foi feito por feature.** Cada mudança nasceu de uma issue, ganhou uma branch curta (`feat/<n>-<assunto>`) e entrou por um PR. A `main` ficou protegida: nada foi commitado direto nela.

- **Vertical por feature, horizontal por PR:** a regra do `shaverly-fluxo` manda fatiar na vertical, e as *features* foram entregues completas, uma de cada vez, da regra à tela. Mas, quando a feature passava de 300 linhas, o corte dentro dela foi **por camada**: núcleo, depois API, depois telas. O sem preferência saiu em três PRs, o critério ([#167](https://github.com/lucasokwok/shaverly/pull/167)), a API ([#168](https://github.com/lucasokwok/shaverly/pull/168)) e as telas ([#169](https://github.com/lucasokwok/shaverly/pull/169)). Planos e assinatura seguiram o mesmo caminho (API #96, tela #98, #100, #102 e assim por diante). O login também: backend ([#44](https://github.com/lucasokwok/shaverly/pull/44)) e depois a tela. Cada PR tinha testes e passava no CI, mas só o último deles entregava algo que o usuário via. Diga isso com franqueza: o ideal do processo era vertical, e na prática o limite de tamanho empurrou para um corte por camada.
- **Limite de tamanho:** até 300 linhas por PR; de 301 a 500 é alerta amarelo; acima disso, divide-se a issue. A regra nasceu depois que os nossos primeiros PRs (#23, #25 e #33) passaram de milhares de linhas; a issue foi aberta pelo João ([#54](https://github.com/lucasokwok/shaverly/issues/54)). Veja a seção 14.
- **Ordem decidida antes de codar:** a RD-026 fixa a ordem (sem preferência, destaque, barbeiros, convite, agenda de 7 dias, fotos) e manda cortar de trás para a frente se faltar tempo.
- **Sem backlog antecipado:** a issue é criada quando o trabalho vai ser feito, e o plano e os cortes ficam em `docs/prioridades.md`.
- **Cuidado ao afirmar:** a *organização do trabalho* é por feature. A *estrutura de pastas* do código é por camada (`nucleo/` e `casca/`), não por feature. Se perguntarem, diga isso.

Evidência: [05-historico.md](05-historico.md), [prioridades](../prioridades.md), [fluxo dos agentes](../../.agents/skills/shaverly-fluxo/SKILL.md).

## 3. Planejamento: do excesso de ideias ao essencial (YAGNI)

- **Começo (relato do Lucas):** chuva de ideias, com tudo o que uma barbearia poderia querer. A visão inicial em `requirements.md` já previa lembretes por WhatsApp, por exemplo.
- **Durante o desenvolvimento:** passamos a aplicar o YAGNI, só construindo o que era necessário agora. O repositório registra a prática, mas **não usa o termo "YAGNI"**: issues criadas só quando a mudança é planejada, sem backlog antecipado, e a regra "com falta de tempo, corta-se de baixo para cima".
- **Prioridades em ordem:** seis prioridades (fundação, agenda confiável, acesso e publicação, assinaturas, desempenho, complementos), sem datas por etapa. A ordem diz o que vem primeiro, e o que está embaixo é cortado primeiro. Dá para adiantar tarefas de qualquer prioridade, e uma tarefa parada por fator externo não segura as outras. Dentro dos complementos, a ordem também era fixa.
- **Cortes registrados com motivo (05/12/2026, por falta de tempo):** a integração com o WhatsApp, o segundo adapter de gateway real e os benefícios (regras nunca definidas). Também ficaram para depois a verificação de telefone (RD-017) e os gráficos.
- **Replanejamento:** as três sprints de 3 dias foram trocadas por prioridades no primeiro dia (RD-013), porque a Sprint 2 acumulava sete entregas e o pagamento todo ficava no fim. Em 05/12 a tela de serviços foi adiantada junto da comissão.
- **Efeito do corte do WhatsApp:** o aviso de não pagamento ficou só na tela do cliente, que vê os agendamentos ameaçados e o horário limite, sem e-mail nem WhatsApp (RD-023).

Evidência: [prioridades](../prioridades.md), RD-013, RD-017, RD-026.

## 4. TDD

Regra de negócio começa por um teste que falha, e o teste é visto falhar antes da implementação.

- **Núcleo puro:** as decisões são funções que recebem fatos e devolvem a decisão, testadas sem mock. O relógio e o sorteio entram como valores. Exemplos: o prazo de 2h do não pagamento e a ordem do "sem preferência".
- **Os registros trazem as contagens:** no cancelamento por falta de pagamento, 9 testes novos falharam antes da implementação ([registro](../ai/2026-12-04-cancelamento-por-falta-de-pagamento.md)). No "sem preferência", falharam 9 testes de integração antes do código ([registro](../ai/2026-12-05-sem-preferencia.md)).
- **Um defeito pego por teste:** o teste de pedidos simultâneos recebia `[201, 201]` sem a restrição no banco, e repetido muitas vezes revelou um *deadlock*. Resultado: a restrição no banco e a trava por profissional ([ADR 0006](../adr/0006-conflito-garantido-no-banco.md)).
- **Honestidade:** alguns testes de tela foram escritos junto com a implementação, sem serem vistos falhar. Os registros dizem quais.

Evidência: [04-testes.md](04-testes.md).

## 5. Arquitetura

- **É um monólito modular:** uma só aplicação (um repositório com `src/backend` e `src/frontend`, publicada como um site e uma função de API), dividida em módulos de domínio, e não em serviços separados. Os microsserviços foram descartados por custo de rede e operação sem necessidade ([ADR 0002](../adr/0002-monolito-modular-fcis.md)).
- **Núcleo funcional e casca imperativa:** `nucleo/` não importa banco, HTTP, relógio nem aleatoriedade, e o ESLint impede a importação ([ADR 0002](../adr/0002-monolito-modular-fcis.md), `testes/unidade/fronteira-do-nucleo.test.ts`).
- **Portas e adapters:** o domínio conhece só a porta do gateway.
- **Segurança no backend:** a autorização é decidida por função pura e a rota sem ação declarada é recusada. Todo dado de gestão é limitado à barbearia do usuário, e o conflito de horário é garantido pelo banco.
- **Publicação contínua:** Vercel e Neon, com CI obrigatório. O CI recusa dependência de produção com vulnerabilidade alta ou crítica.

Evidência: [02-codigo.md](02-codigo.md), [ADRs](../adr/).

## 6. O adapter do gateway e como ele funciona

- **A porta:** `nucleo/gateway-de-pagamento.ts` define o que o sistema precisa: iniciar a assinatura, cancelar e encerrar a cobrança mensal.
- **Dois adapters:** `casca/gateway-asaas.ts` (real, em sandbox) e `casca/gateway-falso.ts` (local, com botões Aprovar e Recusar que só existem por variável de ambiente).
- **Um contrato só:** `testes/unidade/contrato-do-gateway.ts` roda o mesmo conjunto de testes nos dois adapters. Quem implementar um terceiro (Stripe, Pagar.me) precisa passar nele.
- **Só o aviso do gateway ativa a assinatura:** voltar da página de pagamento não ativa nada (RF-082). O estado da assinatura vem do evento (*webhook*).
- **O cartão nunca passa pelo sistema:** o cliente paga na página do gateway.
- **Limite da abstração:** foi decidido que a assinatura recorrente fica no gateway, e não em cobrança manual nossa, porque trocar de gateway não pode piorar o uso ([aprendizados](06-aprendizados.md), [ADR 0004](../adr/0004-gateway-de-pagamento.md)).

## 7. Split de pagamento

- **Como funciona:** o cliente assina um plano de R$ 80,00. O Shaverly retém 10% e 90% vão para a carteira da barbearia. No Asaas, o percentual incide sobre o **valor líquido**, então a taxa do gateway é repartida na mesma proporção (RF-081).
- **Cada barbearia tem a própria carteira (subconta)** no gateway, e o repasse é feito pelo próprio gateway, não por nós.
- **O que foi comprovado em sandbox:** assinatura criada pelo site publicado, pagamento com cartão de teste, *webhook* recebido e assinatura ativa. A cobrança foi confirmada (líquido de R$ 77,92) e o split de R$ 70,12 (90%) foi registrado. O cancelamento pela tela removeu a cobrança futura no painel do Asaas.
- **O que NÃO foi observado:** o crédito do split ficou como `AWAITING_CREDIT`, e o saldo das contas continuou em zero no sandbox. Não afirme que o dinheiro chegou. Renovação com falha real de cartão, reembolso e produção também não foram testados.
- **Descobertas do teste cedo:** o Asaas recusou subcontas de pessoa física, a situação "aprovada" escondia dados pendentes e o campo do split tinha nome diferente da documentação (`percentageValue`). A Stripe também foi testada, com 10% de comissão.

Evidência: [gateways-de-pagamento.md](../architecture/gateways-de-pagamento.md), RD-023 em `docs/requirements.md`.

## 8. Cenários que a IA trouxe e que não tínhamos previsto

O processo era perguntar (`/grill-me`) antes de codar. As perguntas e propostas da IA revelaram casos que a equipe não tinha listado. O Lucas decidia, e às vezes rejeitava.

| Cenário | O que a IA levantou | Decisão humana |
|---|---|---|
| **Agendamento que cai no próximo ciclo do plano** | O que fazer com um atendimento marcado depois do fim do ciclo pago, quando a próxima mensalidade ainda não foi cobrada | Com a assinatura ativa, ele **já conta na cota do ciclo seguinte, presumindo que o pagamento virá** (issue #113). Se o pagamento é confirmado, nada muda. Se o gateway avisa que não foi pago, o agendamento é cancelado, a menos que o pagamento seja confirmado até 2h antes do início; com o aviso a menos de 2h, cancela na hora. Ninguém desfaz esse cancelamento, e um pagamento posterior não o restaura. Avulsos e agendamentos do ciclo pago continuam |
| **O cenário mais improvável: "pelo plano · não pago"** | O atendimento já aconteceu quando o aviso de não pagamento chega tarde. A IA poupou o já realizado e, diante da discordância sobre transformá-lo em avulso, apresentou quatro alternativas | O atendimento fica no histórico como **"pelo plano · não pago"**, e volta a "pelo plano" se o pagamento chegar; transformá-lo em avulso foi rejeitado ([registro](../ai/2026-12-04-cancelamento-por-falta-de-pagamento.md)). O cliente vê no sistema os agendamentos ameaçados e o horário limite de cada um, sem e-mail nem WhatsApp |
| **Não pagamento impossível de demonstrar** | Sem botões de simulação na assinatura ativa, o não pagamento não podia ser provocado pela tela | Botões de simulação aceitos ([registro](../ai/2026-12-05-aviso-de-nao-pagamento.md)) |
| **Cancelamento sem tarefa agendada** | Aplicar o prazo na primeira consulta ou alteração da agenda depois do limite, sem *job* | Aceito |
| **Convite por e-mail** | A IA recusou a conversão automática de conta por e-mail ou propôs um código presencial, apontando que, sem verificação, quem souber o e-mail e criar a conta antes do barbeiro entra no lugar dele | Lucas **aceitou o risco**, só com e-mail nunca usado, e deixou o convite do Neon Auth para avaliar depois |

Outras regras fechadas no `/grill-me` e que valem como exemplo, mas **confirme com o Lucas se a ideia partiu da IA antes de afirmar isso**: se o barbeiro escolhido for ocupado por outro pedido, tenta-se outro livre (RD-026); a cota dos dependentes é uma só, dividida entre todos (RF-079); plano desativado não afeta quem já assina (RF-078).

Também vale contar onde a IA errou: disse que o convite por e-mail exigiria contratar um serviço sem conferir (o Neon Auth tem um, em beta) e corrigiu depois de pesquisar. Além disso, o teste de ordem entre dois agendamentos no mesmo horário passou no computador e falhou no CI.

## 9. Diferenciais do produto

- **Agendamento sem preferência com destaque:** o cliente não escolhe o profissional e o sistema atribui por "menos atendimentos no mês", contando só agendados e concluídos (falta e cancelado não contam). O dono pode ligar "Priorizar o destaque": se o destaque estiver livre e fizer o serviço, ele recebe o pedido, e a vez passa pelo critério se não. O destaque ganha uma estrela na foto.
  - **Decisão que mudou o desenho:** a primeira versão tinha destaque por mês e registro dos meses. O Lucas rejeitou depois de pronta e quis uma lista única, que vale na hora ([registro](../ai/2026-12-05-destaque-do-mes.md)).
- **Planos com cotas:** serviços inclusos com quantidade por ciclo para o titular e outra para os dependentes. O agendamento mostra "Este agendamento está incluso no plano." antes de confirmar, e o saldo diminui.
- **Comissão por serviço e financeiro:** o dono define a comissão do avulso e do plano, o barbeiro só vê a própria, e o financeiro separa recebidos, a receber, atraso e comissões.
- **Escolha do profissional pela foto**, com escala semanal por barbeiro e convite por e-mail.
- **Conta do balcão** gerada pelo dono, com e-mail e senha mostrados uma única vez.
- **Isolamento entre barbearias:** o dono da segunda barbearia não vê nada da primeira.

## 10. Regras de negócio que mostram domínio do projeto

Cada regra tem origem numa RD e é decidida por uma função pura, testada sem banco.

**Agenda e situação do agendamento (RD-014, RD-015)**
- **Só 7 dias à frente** (RF-035): agenda-se de hoje até 7 dias depois, no fuso da barbearia. Hoje, só horários que ainda não começaram, sem antecedência mínima.
- **Falta e conclusão só a partir do início** (RF-038): a barbearia não marca "falta" antes do horário, e o sistema não impõe tolerância. Está em `nucleo/situacao.ts` (`agora >= inicio`).
- **Cancelar vale antes, durante ou depois do horário**, e cancelamento e falta liberam o horário. Concluir antes do fim libera o tempo restante.
- **Passou do fim sem ninguém mexer?** O sistema presume concluído (RF-039).
- **Desfazer só antes do fim**, e a troca é recusada se o horário já foi ocupado por outro agendamento.
- **Cancelamento feito pelo sistema** (falta de pagamento ou fim da assinatura) **não é desfeito por ninguém**. O campo `canceladoPor` guarda quem cancelou.
- **Conflito garantido pelo banco** (restrição de sobreposição), e o mesmo titular tem uma reserva por vez e até 4 por cadastro (RD-016).

**Clientes (RD-009)**
- O telefone identifica o cadastro. O dependente fica sob o responsável. Agendar sem telefone não cria cadastro.

**Direcionamento "sem preferência" (RD-011, RD-026)**
1. O cliente vê os horários livres de todos os profissionais vinculados ao serviço e não escolhe um. A confirmação diz quem foi atribuído.
2. **Destaque primeiro:** se o dono ligou "Priorizar o destaque" (começa desligado) e o destaque está livre e faz o serviço, ele recebe o pedido.
3. **Critério do dono:** "menos atendimentos" ou "aleatório". No primeiro, o empate é resolvido por sorteio.
4. **Quem conta como atendimento:** só agendados e concluídos **no mês do horário escolhido**. Falta e cancelado não contam.
5. **Se o escolhido foi ocupado por outro pedido** no mesmo instante, tenta-se o próximo da ordem.
6. O sorteio entra no núcleo como valor, então a ordem é testável sem aleatoriedade (`ordemDeAtribuicao`).

**Planos e cotas (RD-023)**
- O dono cria o plano com serviços e quantidades; o plano não é editado, só desativado, e quem já assina não é afetado.
- A cota do titular e a dos dependentes são separadas, e a dos dependentes é uma só, dividida entre todos.
- **Cancelar devolve a cota, falta consome**, e desfazer recalcula.
- Um agendamento avulso nunca vira "pelo plano", mesmo que uma cota seja liberada depois.
- Sem saldo ou com serviço fora do plano, o agendamento sai avulso, e a tela avisa antes de confirmar.
- **Só o aviso do gateway ativa** a assinatura. Uma assinatura em andamento por barbearia (RF-080).
- **Cancelar a assinatura:** as cobranças param na hora, o saldo vale até o fim do ciclo pago e não há reembolso pelo sistema (RF-087).
- **Em atraso:** sem carência. Os agendamentos já marcados pelo plano continuam, mas novos saem avulsos (RF-086).
- **Taxa do Shaverly de 10%**, igual para todas, sobre o valor líquido (RF-081).

**Perfis (RD-018)**
- O barbeiro só vê a própria agenda e a própria comissão. O dono da segunda barbearia não vê nada da primeira.

## 11. Tecnologias e para que serviram

| Tecnologia | Para que foi usada |
|---|---|
| **TypeScript** (Node 24, npm workspaces) | Uma só linguagem no backend e no frontend, em um repositório com dois pacotes |
| **Fastify** | A API HTTP. Também repassa o login ao Neon Auth, pelo nosso endereço |
| **Zod** | Validação de entrada nas rotas e no frontend |
| **PostgreSQL 17** | O banco. Garante o conflito de horário com uma restrição de sobreposição |
| **Docker** (`compose.yaml`) | Sobe o PostgreSQL local com `npm run db:up`, com *healthcheck*, para desenvolver e rodar os testes de integração com banco real |
| **Neon** | PostgreSQL serverless na nuvem, o banco de produção e dos dados da demo |
| **Drizzle ORM e drizzle-kit** | Esquema, consultas e migrações do banco |
| **Neon Auth** | Contas, senhas e emissão do token do login por e-mail e senha. O backend confere o token com a biblioteca **jose** e consulta a liberação de acesso a cada pedido ([ADR 0007](../adr/0007-neon-auth-com-repasse.md)) |
| **React 19 e Vite** | A interface (as telas dos três perfis) |
| **Vitest, Testing Library e jsdom** | Testes do núcleo, da API com banco real e das telas |
| **ESLint** | Qualidade do código e a fronteira do núcleo, que não pode importar banco, HTTP ou relógio |
| **GitHub Actions** | CI obrigatório para o merge: tipos, lint, testes, build e `npm audit` |
| **Vercel** | Hospedagem: o frontend estático e a API como função serverless, na região de São Paulo. O deploy é manual ([ADR 0008](../adr/0008-publicacao-na-vercel.md)) |
| **Asaas (sandbox)** | O gateway real: assinatura recorrente, página de pagamento, *webhook* e split |
| **Playwright** | Conferir as telas no navegador e criar os clientes da demonstração. Ainda não há teste automatizado de navegador |

**Atenção ao Better Auth:** o Better Auth foi avaliado como alternativa no ADR 0007 (rodaria no nosso backend, com tabelas e sessões sob nossa responsabilidade) e **não foi adotado**. O login usa o Neon Auth. Se a ideia é dizer que o Better Auth está por baixo do Neon Auth, confirme na documentação do Neon antes, porque o repositório não afirma isso.

## 12. Skills: `/grill-me`, `/to-spec` e o fluxo que adaptamos

**Comprovado no repositório:**
- `grill-me`, `grilling` e `to-spec` vêm do repositório `mattpocock/skills` e foram instalados em 27/11/2026 (commit `f875490`, `skills-lock.json`).
- **`/grill-me`:** a IA entrevista a pessoa, uma decisão por vez, antes de qualquer código. Aparece em 22 registros de `docs/ai/` e em 8 menções na `docs/requirements.md`. As respostas viram RDs, critérios Dado/Quando/Então na issue e termos no `CONTEXT.md`. Exemplos: conta do balcão (RD-027), cotas e não pagamento (RD-023), volume do histórico fictício.
- **`/to-spec`:** transforma a conversa em uma especificação publicada na issue, sem nova entrevista. O uso documentado está no planejamento do login ([registro](../ai/2026-11-30-login-da-equipe.md)).
- **Skills próprias:** `shaverly-fluxo` (28/11, o passo a passo de cada tarefa: issue, branch, TDD, verificação, registro de IA e PR) e `shaverly-visual` (06/12, o padrão visual das telas). O `AGENTS.md` aponta para elas e vale para Claude Code e Codex.

**Relato do Lucas, sem registro no repositório:** no começo, a equipe tentou o fluxo completo do Matt Pocock (`to-spec`, `to-tickets`, implementar e revisar), mas o consumo de tokens era muito alto. Por isso reduziram skills e criaram as próprias. O repositório não guarda `to-tickets`, implementar ou revisar, nem medição de tokens, então apresente isso como relato, sem número.
- O que o repositório confirma é o resultado: ficaram as skills de entrevista e de especificação, e o resto virou o `shaverly-fluxo`, mais curto e com as regras do projeto (tamanho de PR, TDD, registro de IA, nada de formatadores).
- Para o slide, vale uma frase de aprendizado: um fluxo genérico completo custava mais do que rendia, e um fluxo enxuto escrito para o projeto funcionou melhor. Se quiser, registre também quando a decisão foi tomada.

## 13. Uso de IA com decisão humana

- Há um registro por mudança relevante em `docs/ai/`, com cinco campos: o que foi pedido, o que a IA propôs, o que a equipe decidiu ou rejeitou, os erros da IA e como foi verificado.
- O agente não aprova PRs nem faz merge sem pedido explícito, e a IA nunca recebe segredo (o repositório é público).
- **Regra escrita onde o agente lê** (`AGENTS.md`): o limite de PR só passou a funcionar quando virou instrução do agente.

Evidência: [registro de IA](../ai/README.md).

## 14. Melhorias no processo

1. **Limite de tamanho do PR (a principal).**
   - **O problema:** no começo não havia limite. O #23 teve +5.424 linhas, o #25 +4.573, o #33 +3.726 e o #44 +2.051. Com um PR tão grande, ficava difícil responder, quando o João perguntava por uma alteração, em qual PR ela tinha entrado, e difícil de revisar (relato do Lucas, sem registro disso na issue; a issue #54 só cita a dificuldade de revisar). Esses PRs entraram sem revisão registrada.
   - **Quem propôs:** o João abriu a [issue #54](https://github.com/lucasokwok/shaverly/issues/54), apoiado nas aulas sobre pequenos lotes, PRs revisáveis e raio de impacto.
   - **A regra:** até 300 linhas é verde, de 301 a 500 é amarelo (dividir ou justificar) e acima de 500 não abre PR, divide-se a issue. Vale para os agentes dos dois integrantes, porque está no `AGENTS.md` e no `shaverly-fluxo`.
   - **Ajustes depois:** o `package-lock.json` e o *snapshot* das migrações saíram da contagem, e o modelo de PR passou a pedir o tamanho.
   - **Decisão consciente:** a IA desaconselhou checar o tamanho no CI na semana da entrega, pelo atrito com casos legítimos, e a equipe seguiu assim ([registro](../ai/2026-12-02-tamanho-dos-prs.md)).
   - **Resultado:** cada alteração tem um PR que cabe na cabeça, com título e linhas de código para apontar.
2. **Aviso de revisão pendente:** antes de abrir um PR novo, o agente confere se há PR do outro integrante esperando a revisão da pessoa e avisa. É um aviso, não um bloqueio. A revisão é bem-vinda, mas não obrigatória, para não atrasar o prazo (decisão de 27/11, quando o PR #2 entrou sem revisão).
3. **Regras de segurança do agente:** adicionar arquivos ao commit pelo nome, sem `git add .`, e não rodar formatadores em massa (regra 11 do `AGENTS.md`, de 03/12).
4. **Conferir o banco antes de testar:** o `.env` apontava para a produção, e testes gravaram lá. Passamos a conferir o host do `DATABASE_URL` antes de rodar testes ou migrações (retrospectiva da prioridade 3).
5. **Ver a tela no navegador antes de pedir revisão** e **conferir a base do PR antes do merge**, depois que um PR empilhado entrou na branch de baixo e não na `main` (#131). Ambas vêm da retrospectiva da prioridade 4.
6. **Retrospectivas por prioridade** em `docs/prioridades.md`, com o que funcionou, o que atrapalhou e o que muda.

**Aprendizados técnicos que também mudaram o jeito de trabalhar:**
- **404 só na Vercel:** a simulação local passou, mas as rotas com mais de um nível quebraram no deploy real. Publicar cedo deixou tempo para corrigir ([ADR 0008](../adr/0008-publicacao-na-vercel.md)).
- **Deadlock que só aparecia com repetição:** o teste de concorrência passava uma vez e falhava depois.

## 15. Demo: o que mostrar e o que evitar

- **Ordem sugerida:** cliente agenda sem preferência e vê "incluso no plano", depois o dono vê financeiro e dashboard, e por fim o barbeiro vê só a própria agenda.
- **Pagamento ao vivo:** o captcha do Asaas é manual. Use a assinatura já ativa (Camila Duarte) ou assine com um cliente novo, só se houver tempo.
- **Site publicado:** confirme antes que o último deploy inclui os merges mais recentes.
- **Plano B:** sistema local (`npm run db:up`, `npm run db:preparar`, `npm run dev`) ou `npm run check` ([01-demo.md](01-demo.md)).
- **Não há teste automatizado de navegador.** O fluxo completo foi feito à mão no site e no sandbox.

## 16. Prints de tela para os slides

**Em 07/12:** os [slides](slides.pptx) usam as telas 3 e 4, além do dashboard e da agenda do barbeiro, em [`imagens/`](imagens/). As telas 1 e 2 não foram capturadas: a conta da Camila estava sem assinatura no site. Barbearia da apresentação: **Navalha de Ouro Barbearia**.

**Como capturar:**
- **De onde:** site publicado, com os dados fictícios da demonstração. Confirmar antes se o último deploy é o da `main`.
- **Tamanho:** desktop. Mesmo enquadramento nos quatro, para ficarem coerentes no slide.
- **Contas:** os e-mails e as senhas ficam em `credenciais-demo.local.md`, ignorado pelo git. **Não copiar e-mail nem senha para o documento, para os slides ou para o nome do arquivo.**
- **Regra de ouro:** não clicar em "Confirmar" no agendamento. Parar na tela com o aviso, para não criar agendamento nos dados da demo.
- **Conferir antes de salvar:** nenhum dado real ou segredo visível, e a barbearia no cabeçalho é a Navalha de Ouro.

| # | Tela | Conta (da demo) | O que precisa aparecer | Slide |
|---|---|---|---|---|
| 1 | Agendamento com o aviso do plano, antes de confirmar | Camila Duarte (cliente que assina o plano na Navalha de Ouro) | O texto "Este agendamento está incluso no plano." depois de escolher serviço, profissional, dia e horário. Escolher um serviço incluso no plano e um horário dentro do ciclo pago | Abertura: a dor. Fica ao lado do print do outro aplicativo |
| 2 | "Minha assinatura" com o saldo | Camila Duarte | O saldo do ciclo separado entre titular e dependentes | Abertura: a dor, e planos |
| 3 | Escolha do profissional com "Sem preferência" | Camila Duarte | "Sem preferência" como primeira opção, as fotos e a estrela no destaque (Rafael Souza) | Diferenciais |
| 4 | Financeiro do dono | Marcos Andrade (dono da Navalha de Ouro) | Recebidos, a receber, atraso e comissões, no período com mais dados | Diferenciais e split |

**Ao lado do print 1:** o print do outro aplicativo, tirado pelo Lucas, que mostra o preço de avulso antes de confirmar. Ocultar o nome do aplicativo e da barbearia. A legenda é o contraste: lá o valor de avulso aparece antes de confirmar e só depois muda, aqui o aviso vem antes.

**Se algo não aparecer como esperado:**
- **Sem saldo no print 2:** a assinatura da Camila pode estar com o ciclo vencido. Conferir a situação dela antes de capturar.
- **Sem destaque no print 3:** conferir se o dono definiu o destaque. A estrela aparece mesmo com a prioridade desligada.
- **Financeiro vazio no print 4:** escolher outro período, pois a barbearia tem cerca de 3 meses de histórico fictício.
