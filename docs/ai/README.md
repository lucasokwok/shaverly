# Registro de uso de IA

Uma entrada por mudança relevante, criada a partir de [`modelo.md`](modelo.md), no mesmo PR da mudança. Os registros anteriores a 28/11/2026 continuam em [`../ai-usage.md`](../ai-usage.md).

É relevante o que envolve regra de negócio, arquitetura, segurança, processo ou um erro que ensinou algo. Correções triviais não precisam de entrada.

## Índice

| Data | Entrada | Destaque para a apresentação |
|---|---|---|
| 19/11 | [IA-001 a IA-006](../ai-usage.md) | A IA fez perguntas e a equipe decidiu as regras |
| 22–27/11 | [Identidade visual e protótipo](../ai-usage.md) | Iterações da landing com verificações e limites |
| 28/11 | [Organização do projeto](2026-11-28-organizacao-do-projeto.md) | Propostas da IA rejeitadas ou revistas |
| 28/11 | [Tipos de issue](2026-11-28-tipos-de-issue.md) | Padrão de projetos reais adotado após explicação |
| 28/11 | [Estrutura TypeScript, Docker e CI](2026-11-28-estrutura-typescript.md) | Regra de arquitetura virou teste automático |
| 28/11 | [Agendamento pela barbearia](2026-11-28-agendamento-pela-barbearia.md) | Perguntas da IA revelaram regras que mudaram duas decisões |
| 28/11 | [Teste dos gateways](2026-11-28-teste-dos-gateways.md) | Teste real revelou uma restrição de conta antes dos adapters |
| 28/11 | [Sprints substituídas por prioridades](2026-11-28-prioridades.md) | Replanejamento registrado com o motivo |
| 28/11 | [Disponibilidade e conflito](2026-11-28-disponibilidade.md) | Pedidos simultâneos protegidos pelo banco e comprovados por teste |
| 28/11 | [Cancelamento, conclusão e histórico](2026-11-28-cancelamento-e-historico.md) | A equipe rejeitou duas recomendações sobre quando cancelar e concluir |
| 29/11 | [Novo teste do Asaas](2026-11-29-teste-do-asaas.md) | Assinatura com split funcionou depois de resolver pendências da conta |
| 30/11 | [Reservas simultâneas do cliente](2026-11-30-reservas-simultaneas.md) | A equipe revisou uma regra ao ler o resumo e mudou o desenho da tela |
| 30/11 | [Área do cliente](2026-11-30-area-do-cliente.md) | A equipe aceitou um risco de privacidade contra a recomendação da IA, e ele ficou registrado |
| 30/11 | [Login da equipe](2026-11-30-login-da-equipe.md) | Perguntas em rodadas viraram uma especificação com permissões por perfil |
| 30/11 | [Teste do Neon Auth](2026-11-30-teste-do-neon-auth.md) | O teste achou uma falha de sessão com cookies bloqueados antes do código |
| 01/12 | [Backend do login](2026-12-01-login-backend.md) | Cada rota testada com cada perfil, com token conferido de verdade |
| 01/12 | [Tela de login](2026-12-01-tela-de-login.md) | Login conferido no navegador, inclusive com cookies de terceiros bloqueados |
| 01/12 | [Publicação na Vercel](2026-12-01-publicacao-na-vercel.md) | A IA conferiu a documentação antes de propor a arquitetura e separou o que foi simulado do que foi testado |
| 02/12 | [Auditoria de dependências](2026-12-02-auditoria-de-dependencias.md) | Lacuna apontada pela comparação com as aulas virou verificação automática no CI |
| 02/12 | [Tamanho dos PRs](2026-12-02-tamanho-dos-prs.md) | PRs de milhares de linhas viraram regra de 300 (alerta) e 500 linhas (máximo) para os agentes dos dois integrantes |
| 02/12 | [Planejamento do autoagendamento](2026-12-02-autoagendamento.md) | João reformulou a busca de clientes para proteger dados entre barbearias |
| 02/12 | [API da conta de cliente](2026-12-02-api-da-conta-de-cliente.md) | O e-mail da ligação vem do token, não do formulário |
| 02/12 | [Telas da conta de cliente](2026-12-02-telas-da-conta-de-cliente.md) | O telefone é conferido antes de criar a conta no login |
| 03/12 | [Completar o cadastro de cliente](2026-12-03-completar-cadastro.md) | A fatia foi dividida em dois PRs para ficar abaixo de 300 linhas |
| 03/12 | [Conferência antes de criar a conta](2026-12-03-conferencia-antecipada.md) | João manteve a conferência antes do autoagendamento |
| 03/12 | [Rotas do autoagendamento](2026-12-03-rotas-do-autoagendamento.md) | João dividiu o PR ao passar de 300 linhas |
| 04/12 | [Lista duplicada](2026-12-04-lista-duplicada.md) | O teste no navegador achou um defeito que os testes não pegavam |
| 04/12 | [Barbearia favorita](2026-12-04-barbearia-favorita.md) | Última entrega da prioridade 3 |
| 04/12 | [Cliente novo no balcão](2026-12-04-cliente-novo-no-balcao.md) | Lucas abandonou a ligação por e-mail pela complexidade |
| 04/12 | [Busca no balcão: tela](2026-12-04-busca-no-balcao-tela.md) | A tela reaproveita o campo de telefone que já existia |
| 04/12 | [Busca no balcão: API](2026-12-04-busca-no-balcao-api.md) | Lucas aceitou o risco de ligar a conta pelo e-mail |
| 04/12 | [Renomeia para fichas de clientes](2026-12-04-renomeia-fichas-de-clientes.md) | A renomeação das funções ficou de fora, para não crescer o PR |
| 04/12 | [Publicação e validação do Asaas](2026-12-04-publicacao-e-validacao-do-asaas.md) | O reCAPTCHA não foi contornado: o pagamento foi manual |
| 04/12 | [Webhook do Asaas](2026-12-04-webhook-asaas.md) | A IA não viu os testes falharem antes e conferiu depois |
| 04/12 | [Adapter Asaas](2026-12-04-adapter-asaas.md) | O sandbox decidiu onde a documentação divergia |
| 04/12 | [Telas da assinatura](2026-12-04-telas-da-assinatura.md) | O pagamento simulado ficou na própria área da barbearia |
| 04/12 | [Resultado do pagamento](2026-12-04-resultado-do-pagamento.md) | O *webhook* público ficou para o Asaas, que o autentica |
| 04/12 | [Início da assinatura](2026-12-04-iniciar-assinatura.md) | A porta do gateway nasce só com o que esta entrega usa |
| 04/12 | [Cliente vê os planos](2026-12-04-cliente-ve-planos.md) | Lucas aprovou a simulação de pagamento sem campos de cartão |
| 04/12 | [Tela de planos do dono](2026-12-04-tela-de-planos.md) | Lucas aceitou antecipar a assinatura ao consumo das cotas |
| 04/12 | [Planos do dono na API](2026-12-04-planos-do-dono.md) | A fatia foi dividida para caber no tamanho do PR |
| 04/12 | [Dependente no autoagendamento](2026-12-04-dependente-no-autoagendamento.md) | Lucas pediu cotas por serviço e controle de uso nos planos |
| 04/12 | [Renomeia o acesso da equipe](2026-12-04-renomeia-acessos-da-equipe.md) | Lucas recusou nomes que confundiam login e cliente |
| 04/12 | [Conferência só do telefone](2026-12-04-conferencia-so-do-telefone.md) | O e-mail repetido ficou só com o serviço de login |
| 04/12 | [Banco e responsabilidades](2026-12-04-banco-e-responsabilidades.md) | A IA gravou testes na produção; os dados foram apagados e o `.env` corrigido |
| 04/12 | [Tela de escolha do autoagendamento](2026-12-04-tela-de-escolha.md) | João trocou o aviso provisório para não parecer adiamento |
| 04/12 | [Cliente agenda para si](2026-12-04-agendar-pelo-cliente.md) | A ligação ao cadastro foi feita no mesmo passo da gravação |
| 04/12 | [Consulta do cliente](2026-12-04-consulta-do-cliente.md) | João aceitou adiar a tabela de situações com IDs |
| 04/12 | [Cancelamento pelo cliente](2026-12-04-cancelamento-pelo-cliente.md) | Coluna "cancelado por" agora; tabela de situações depois |
| 03/12 | [Pausa do deploy](2026-12-03-pausa-do-deploy.md) | O deploy automático da `main` foi desligado até a versão final |
| 04/12 | [Consumo das cotas ao agendar](2026-12-04-consumo-das-cotas.md) | Lucas rejeitou a recomendação sobre o ciclo ainda não pago e simplificou o desfazer |
| 04/12 | [Desfazer um cancelamento sem saldo](2026-12-04-desfazer-sem-saldo.md) | A mesma conferência vale para sair de cancelado por qualquer caminho |
| 04/12 | [Cancelamento por falta de pagamento](2026-12-04-cancelamento-por-falta-de-pagamento.md) | A equipe trocou o cancelamento imediato por um prazo e escolheu entre alternativas para o já realizado |
| 05/12 | [Aviso de não pagamento](2026-12-05-aviso-de-nao-pagamento.md) | Sem botões na assinatura ativa, o não pagamento não poderia ser demonstrado pela tela |
| 05/12 | [Aviso antes de um agendamento avulso](2026-12-05-aviso-de-avulso.md) | O aviso e a marca do agendamento saem da mesma regra |
| 05/12 | [Saldo das cotas na tela](2026-12-05-saldo-das-cotas.md) | Os testes da API foram escritos junto com o código e conferidos depois, fora da ordem do TDD |
| 05/12 | [Protótipo das telas do sistema](2026-12-05-prototipo-das-telas.md) | O front não tinha CSS; João decidiu 16 pontos visuais e separou o visual num protótipo |
| 05/12 | [Aviso e saldo desatualizados na tela](2026-12-05-aviso-desatualizado.md) | A conferência no navegador mostrou o defeito que os testes não cobriam |
| 05/12 | [Protótipo do histórico e dos planos](2026-12-05-prototipo-historico-e-planos.md) | Fatias empilhadas para caber no limite de tamanho |
| 05/12 | [Cancelamento da assinatura ativa](2026-12-05-cancelamento-da-assinatura.md) | A consulta ao sandbox mostrou que o Asaas ignora o filtro que o adapter usaria |
| 05/12 | [Desativar e reativar planos](2026-12-05-desativar-planos.md) | A equipe pediu para ver como seria a reativação antes de decidir |
| 05/12 | [Protótipo da área do cliente, parte 1](2026-12-05-prototipo-cliente.md) | Os textos do app corrigiram uma decisão de design |
| 05/12 | [Protótipo da área do cliente, parte 2](2026-12-05-prototipo-assinatura.md) | Os quatro estados da assinatura, cada um numa tela |
| 05/12 | [Lista de assinantes](2026-12-05-lista-de-assinantes.md) | A equipe pediu ordenações à escolha do dono no lugar de uma ordem fixa |
| 05/12 | [Comissão por serviço](2026-12-05-comissoes-por-servico.md) | A equipe trocou a comissão por profissional pela comissão por serviço, com duas porcentagens |
| 05/12 | [Dashboard de comissões](2026-12-05-dashboard.md) | O navegador mostrou uma ordem errada de opções que os testes não conferiam |
| 05/12 | [Registro da prioridade 4](2026-12-05-registro-da-prioridade-4.md) | O cancelamento no Asaas foi feito à mão pela pessoa e conferido pela IA só em leitura |
| 05/12 | [Criar e editar serviços](2026-12-05-criar-e-editar-servicos.md) | A conferência do planejamento achou quatro pontos ainda abertos antes do código |
| 05/12 | [Financeiro da barbearia](2026-12-05-financeiro.md) | O sistema não guardava os pagamentos, e a equipe pediu o backend antes das telas |
| 05/12 | [Protótipo das telas menores e dos perfis](2026-12-05-prototipo-telas-menores.md) | O teste do João achou a navegação que as capturas não mostravam |
| 05/12 | [Agendamento sem preferência](2026-12-05-sem-preferencia.md) | A pessoa preferiu não criar issues antecipadas ao ser lembrada da regra do projeto |
| 05/12 | [Destaque](2026-12-05-destaque-do-mes.md) | A equipe trocou a escolha mês a mês por uma lista única, depois da primeira versão pronta |
| 05/12 | [Barbeiros e escala](2026-12-05-barbeiros.md) | O navegador mostrou seções duplicadas por chaves repetidas, que os testes não cobriam |
| 05/12 | [Convite de barbeiro](2026-12-05-convite-de-barbeiro.md) | A equipe dispensou o aviso por e-mail e manteve a conta criada pelo backend |
| 05/12 | [Agenda de 7 dias do barbeiro](2026-12-05-agenda-de-7-dias.md) | A conferência do planejamento achou quatro pontos abertos antes do código |
| 05/12 | [Fotos dos barbeiros](2026-12-05-fotos-dos-barbeiros.md) | A equipe preferiu reduzir a imagem no navegador, sem biblioteca nova no servidor |
| 05/12 | [Pausa das prévias da Vercel](2026-12-05-pausa-das-previas.md) | As prévias de cada push esgotaram a cota diária, o que a IA não tinha previsto ao enviar commits em sequência |
| 05/12 | [Protótipo interativo da equipe](2026-12-05-prototipo-interativo-equipe.md) | Um teste de cliques achou o histórico desatualizado |
| 05/12 | [Protótipo interativo do cliente](2026-12-05-prototipo-interativo-cliente.md) | A edição de agendamento ficou fora, como no app (decisão 27) |
| 05/12 | [Direcionamentos das telas e elementos](2026-12-05-direcionamentos-e-elementos.md) | A conferência antes do plano achou o protótipo interativo pronto em branches sem PR |
| 05/12 | [Telas do cliente no celular](2026-12-05-cliente-no-celular.md) | O cliente ganhou barra fixa embaixo e a escolha por botões, só com HTML e CSS |
| 05/12 | [Telas do barbeiro no celular](2026-12-05-barbeiro-no-celular.md) | O dashboard do barbeiro trocou a tabela de seis colunas por indicadores empilhados |
| 05/12 | [Dashboard, planos e assinantes do dono no computador](2026-12-05-dono-dashboard-e-planos.md) | Os gráficos ficaram fora do dashboard porque o conteúdo deles não foi definido |
| 05/12 | [Barbeiros, serviços e sem preferência do dono](2026-12-05-dono-barbeiros-e-servicos.md) | O cartão do barbeiro reúne escala, foto e convite nos três estados |
| 05/12 | [Balcão e entrada do barbeiro convidado](2026-12-05-balcao-e-convidado.md) | As decisões do planejamento mostraram duas telas que as sete fatias não cobriam |
| 06/12 | [Skill com o padrão visual](2026-12-06-skill-visual.md) | Só a skill própria entrou no repositório; as de terceiros ficam na máquina de cada um |
| 06/12 | [Tela do financeiro](2026-12-06-tela-do-financeiro.md) | João manteve a tela, que a IA recomendou adiar |
| 06/12 | [Agendamento clicável igual ao do app](2026-12-06-prototipo-agendamento.md) | A varredura achou regras dos requisitos que o protótipo da IA não seguia |
| 06/12 | [Varredura das telas e dia sem horários](2026-12-06-varredura-das-telas.md) | O uso de ponta a ponta achou um defeito que os testes não cobriam |
| 06/12 | [Visual no app: identidade e telas de entrada](2026-12-06-visual-base-no-app.md) | João definiu a ordem das partes; as telas mais usadas na demonstração vêm primeiro |
| 06/12 | [Visual no app: menu e uma seção por vez](2026-12-06-menu-no-app.md) | As seções escondidas continuam montadas, para não perder o digitado |
| 06/12 | [Criar conta sem repetir os dados](2026-12-06-criar-conta-sem-repetir.md) | João achou, usando, uma repetição que os testes não procuravam |
| 06/12 | [Visual no app: cartões de agendamento](2026-12-06-cartoes-de-agendamento.md) | A captura de tela mostrou um selo que espremia o cartão no celular, com os testes passando |
| 06/12 | [Visual no app: detalhes dos cartões](2026-12-06-detalhes-dos-cartoes.md) | João só autorizou seguir se a IA não tivesse decidido nada sozinha, e ela listou o que decidiu |
| 06/12 | [Visual no app: escolhas do agendamento](2026-12-06-escolhas-do-agendamento.md) | O formulário passou de 500 linhas e foi dividido antes de abrir o PR |
| 06/12 | [Visual no app: botão do novo agendamento](2026-12-06-botao-do-novo-agendamento.md) | A confirmação saiu do formulário, que agora fecha ao salvar |
| 06/12 | [Visual no app: menu do cliente](2026-12-06-menu-do-cliente.md) | Uma resposta atrasada mostraria o menu de outra barbearia; um teste cobriu o caso |
| 06/12 | [Visual no app: planos e assinatura](2026-12-06-planos-e-assinatura.md) | O roteiro de testes esperava um aviso que a regra não prevê naquele caso |
| 06/12 | [Visual no app: dashboard, financeiro e assinantes](2026-12-06-numeros-do-dono.md) | Uma falha do roteiro foi resolvida lendo a regra, não mudando o app |
| 06/12 | [Nome de quem entrou no cabeçalho](2026-12-06-nome-de-quem-entrou.md) | O uso mostrou uma falta que a comparação com o protótipo não mostrava |
| 06/12 | [Visual no app: serviços](2026-12-06-servicos.md) | Conferir com as skills achou um nome comprido que alargava a página |
| 06/12 | [Visual no app: barbeiros e sem preferência](2026-12-06-barbeiros.md) | No celular, a escala do protótipo quebrava no meio do turno |
| 06/12 | [Agenda que se atualiza sozinha](2026-12-06-agenda-atualiza-sozinha.md) | A consulta periódica continua com a Agenda escondida por outra seção do menu |
| 06/12 | [Conta do balcão gerada pelo dono](2026-12-06-conta-do-balcao.md) | O teste no Neon Auth real não foi feito: o modo automático negou criar a conta |
| 06/12 | [Favicon do site](2026-12-06-favicon.md) | A primeira versão saiu com a escala do bigode errada; foi pega na prévia |
| 06/12 | [Aba Preferências com a conta do balcão](2026-12-06-aba-preferencias.md) | O teste achou uma mensagem minha que contradizia "sem senha" |
| 06/12 | [Histórico fictício da apresentação](2026-12-06-historico-da-apresentacao.md) | `Map.groupBy` passou no Vitest e falhou no `tsc` do projeto |
| 06/12 | [Comando demo:semear](2026-12-06-demo-semear.md) | A trava de sandbox parou o envio ao Asaas por causa de aspas no `.env`; a falha de rede quase duplicou uma carteira |
| 06/12 | [Datas, botões de dia, filtro, gráfico, grade e landing](2026-12-06-pacote-datas-agenda-landing.md) | Uma falha isolada em um teste da Agenda não foi investigada |
| 07/12 | [Material e pontos principais da apresentação](2026-12-07-material-da-apresentacao.md) | A IA escreveu "fatia vertical" para PRs cortados por camada, e a dor do cliente foi mal entendida até o Lucas corrigir |
| 07/12 | [Slides da apresentação](2026-12-07-slides-da-apresentacao.md) | As telas do plano ficaram sem print por falta de assinatura ativa na demo |
