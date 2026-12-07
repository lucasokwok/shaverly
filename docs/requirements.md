# Shaverly — Descoberta de requisitos

> Documento vivo. Decisões confirmadas são separadas de hipóteses e questões em aberto.
> Atualizado em 30/11/2026. As RDs são lidas em sequência: RD-007 a RD-018, ao final, atualizam o escopo e o planejamento, a RD-009 e a RD-010 alteram a RD-003 e a RD-008, a RD-016 altera a RD-009 e a RD-014, a RD-017 altera a RD-004, a RD-008 e a RD-015, e a RD-018 altera a RD-011 e a RD-015. Menções a sprints em registros anteriores se referem ao plano substituído pela RD-013.

## Visão do produto (fornecida pela equipe)

Shaverly é uma plataforma de gestão para barbearias com visão de gerenciamento de agendamentos, clientes e profissionais, assinaturas, pagamentos e lembretes por WhatsApp.

**Atenção:** os elementos da visão não estão automaticamente aprovados para o MVP.

## RD-001 — Quem pode criar agendamentos?

- **Status:** confirmado pela equipe em conversa.
- **Decisão:** tanto clientes quanto a barbearia poderão criar agendamentos.
- **Requisito funcional RF-001:** o sistema deverá permitir a criação de agendamentos por clientes e por usuários autorizados da barbearia.
- **Implicações a explorar:** identificação do cliente, permissões por perfil, regras de disponibilidade e origem do agendamento. A frase “usuários autorizados” não define ainda quais papéis poderão executar a operação.
- **Ainda não definido:** como os clientes se autenticam ou se identificam; quem pode alterar/cancelar agendamentos; como a barbearia seleciona o cliente; quais restrições de horários são aplicadas.
- **Critérios de aceitação:** pendentes até que os fluxos e regras sejam esclarecidos.

## RD-002 — Identificação do cliente conforme a origem do agendamento

- **Status:** confirmado pela equipe em conversa.
- **Decisão:** no autoagendamento, o cliente precisa criar uma conta Shaverly. Quando um usuário autorizado da barbearia cria um agendamento em nome de um cliente, pode (a) selecionar um cliente já cadastrado ou (b) informar nome completo e telefone, sem exigir que esse cliente crie uma conta para esse agendamento.
- **RF-002:** para criar um agendamento por conta própria, o cliente deverá possuir uma conta Shaverly.
- **RF-003:** usuários autorizados da barbearia deverão poder criar agendamentos vinculando um cliente já cadastrado.
- **RF-004:** usuários autorizados da barbearia deverão poder criar agendamentos informando nome completo e telefone do cliente, mesmo sem selecionar uma conta existente.
- **Observação de escopo:** a equipe ainda não definiu quais perfis internos são autorizados a agendar. O fluxo de cadastro/login ainda não foi especificado.

### Critérios de aceitação preliminares

1. **Dado** um usuário sem conta Shaverly, **quando** tentar agendar por conta própria, **então** o sistema não permitirá concluir o agendamento sem a criação de uma conta.
2. **Dado** um usuário autorizado da barbearia e um cliente cadastrado, **quando** criar um agendamento selecionando esse cliente, **então** o agendamento poderá utilizar esse cadastro.
3. **Dado** um usuário autorizado da barbearia, **quando** criar um agendamento sem selecionar um cliente cadastrado, **então** poderá informar o nome completo e o telefone do cliente para o agendamento.

> Os cenários descrevem apenas o comportamento já confirmado. Ainda faltam regras de validação dos dados, persistência, disponibilidade e permissões específicas.

## RD-003 — Cadastro de cliente, telefone obrigatório e histórico recuperável

- **Status:** confirmado pela equipe em conversa de 19/11/2026.
- **Decisão humana:** **nome completo e telefone serão dados obrigatórios de identificação de clientes em todos os fluxos**. Quando a barbearia registra um agendamento para uma pessoa ainda não cadastrada, o Shaverly mantém um **cadastro de cliente sem conta de acesso**. O histórico de serviços efetivamente realizados deve ser associado ao cadastro desse cliente. Se essa pessoa criar posteriormente uma conta no Shaverly com o mesmo telefone, a experiência pretendida é que consiga acessar seu histórico anterior, mesmo quando os agendamentos foram registrados por funcionários.
- **Distinção de domínio:** **cadastro de cliente** = registro operacional e histórico de atendimentos; **conta de acesso** = identidade autenticável para entrar no Shaverly. Um cadastro pode existir sem conta de acesso.
- **RF-005:** exigir nome completo e telefone na identificação/cadastro de cliente, seja no autoagendamento ou nos agendamentos registrados pela barbearia.
- **RF-006:** quando o funcionário cria agendamento para cliente ainda não cadastrado, manter cadastro reutilizável desse cliente sem exigir conta de acesso.
- **RF-007:** associar ao cadastro do cliente os serviços efetivamente realizados, permitindo histórico anterior à criação da conta de acesso.
- **RF-008:** possibilitar, após a criação de uma conta correspondente, o acesso ao histórico desse cliente anteriormente lançado por funcionários; o telefone coincidente é o elo informado pela equipe, mas a **verificação da posse do telefone antes da associação e visualização do histórico foi confirmada na RD-004**; as demais permissões e o processo de vinculação ainda precisam ser detalhados.

### Critérios de aceitação preliminares

1. **Dado** um agendamento criado por uma conta autorizada da barbearia para uma pessoa sem conta, **quando** forem informados nome completo e telefone, **então** o sistema mantém um cadastro de cliente reutilizável, associado ao agendamento.
2. **Dado** um cliente com cadastro criado por funcionário, **quando** um serviço for concluído e registrado, **então** o atendimento passa a compor o histórico desse cliente.
3. **Dado** um cliente com histórico anterior criado pela barbearia, **quando** posteriormente criar uma conta com o mesmo telefone e for validada a associação com o cadastro preexistente, **então** poderá consultar o histórico que lhe pertence.
4. **Dado** um fluxo de identificação de cliente, **quando** faltar nome completo ou telefone, **então** não poderá ser concluído com os dados incompletos.

> **Ponto de segurança levantado pela IA e confirmado pela equipe na RD-004:** coincidência de telefone, isoladamente, não autoriza visualizar histórico. A posse do número deve ser confirmada por código via SMS ou WhatsApp antes da vinculação. Continuam em aberto: telefone duplicado, alteração/reutilização de números, detalhes do processo e alcance do histórico entre barbearias distintas.

## RD-004 — Verificação de telefone antes de vincular histórico prévio

- **Status:** confirmado pela equipe em 19/11/2026. *(Suspensa na primeira versão pela RD-017.)*
- **Decisão humana:** quando o cliente cria uma conta com um telefone associado a atendimentos registrados anteriormente pela barbearia, o Shaverly **deverá comprovar a posse do número por um código enviado via SMS ou WhatsApp antes de vincular e exibir o histórico**.
- **RF-009:** enviar um código de verificação ao telefone informado, por SMS ou WhatsApp, no fluxo de vinculação do histórico preexistente.
- **RF-010:** exigir verificação bem-sucedida do código antes de associar à conta os registros preexistentes vinculados ao número e antes de disponibilizá-los para consulta.
- **Regra de segurança:** igualdade de telefone **não basta** para conceder acesso. O backend deve impedir a consulta ao histórico anterior enquanto a comprovação do telefone estiver pendente ou falhar.
- **Distinção importante:** confirmar a posse atual do número é uma medida necessária decidida pela equipe, mas **não é, isoladamente, prova absoluta de que a pessoa realizou todos os atendimentos antigos** (por exemplo, um número pode ter sido reciclado). A política para esses casos continua em aberto.
- **Não definido:** escolha definitiva entre SMS, WhatsApp ou ambos; provedor; expiração, tentativas e reenvio de códigos; tratamento de números duplicados, reciclados ou alterados; requisitos de autenticação da conta além da verificação; se o histórico será visível entre barbearias diferentes. Não inventar essas regras na implementação.

### Critérios de aceitação preliminares — RD-004

1. **Dado** um cadastro de cliente com serviços anteriores e o mesmo telefone informado na criação de uma conta, **quando** o titular ainda não tiver confirmado o código, **então** o sistema não deve vincular nem permitir consultar o histórico prévio dessa pessoa.
2. **Dado** um código válido entregue ao telefone informado, **quando** o cliente confirmá-lo com sucesso e não houver outro impedimento de vinculação, **então** o sistema poderá associar a conta ao cadastro correspondente e disponibilizar o histórico autorizado.
3. **Dado** um código incorreto ou uma verificação malsucedida, **quando** houver tentativa de vinculação ou consulta, **então** o histórico anterior deve permanecer inacessível.

> Cenários preliminares: antes da implementação, definir como tratar números duplicados, reciclados e dados de diferentes barbearias. A redação de RF-009 e RF-010 foi elaborada pela IA a partir da decisão humana e deve ser revisada pela equipe.

## RD-005 — Plataforma para múltiplas barbearias independentes

- **Status:** confirmado pela equipe em 19/11/2026.
- **Decisão humana:** o Shaverly será uma plataforma para **várias barbearias independentes**. Cada barbearia terá seus **próprios profissionais, serviços, agendamentos e registros de clientes**.
- **RF-011:** permitir o gerenciamento de múltiplas barbearias independentes na plataforma.
- **RF-012:** associar profissionais, serviços, agendamentos e registros de clientes à respectiva barbearia, mantendo os dados de gestão de cada estabelecimento separados.
- **Requisito de proteção de dados derivado pela IA (a validar formalmente):** operações administrativas de uma barbearia não devem conceder acesso aos registros de outra barbearia sem uma regra de autorização explícita. A separação deve ser imposta pelo backend, não só pela interface.
- **Implicação para RD-003 e RD-004:** o mesmo número de telefone pode aparecer em cadastros operacionais de barbearias diferentes. A vinculação de conta e histórico deve respeitar a origem dos registros e as permissões; confirmação de posse de telefone não concede por si só permissão administrativa entre barbearias.
- **Resolvido na RD-006:** o cliente terá **uma conta única global**, reutilizável em várias barbearias. **Ainda não definido:** como apresentar ao próprio cliente os históricos de várias barbearias; administração de unidades/filiais; regras de compartilhamento de dados; modelo físico de isolamento e tecnologia de persistência.

### Critérios de aceitação preliminares — RD-005

1. **Dadas** duas barbearias independentes cadastradas no Shaverly, **quando** cada uma registrar profissionais, serviços, clientes e agendamentos, **então** esses registros devem permanecer associados à respectiva barbearia.
2. **Dado** um usuário administrativo autorizado apenas na Barbearia A, **quando** tentar consultar ou alterar registros privados da Barbearia B, **então** o backend deverá negar acesso, salvo autorização explicitamente definida. *(Critério de segurança proposto pela IA, sujeito à validação humana.)*
3. **Dado** um telefone encontrado em cadastros de mais de uma barbearia, **quando** uma conta buscar vinculação de histórico, **então** o sistema não poderá presumir que os registros administrativos de todas as barbearias são intercambiáveis. *(A forma exata de consulta pelo próprio cliente ainda será decidida.)*

> A equipe decidiu a **separação de negócio** entre estabelecimentos; não foram escolhidos microserviços, bancos separados, schemas separados ou uma arquitetura técnica específica.

## RD-006 — Conta única de cliente para toda a plataforma

- **Status:** confirmado pela equipe em 19/11/2026.
- **Decisão humana:** cada cliente terá **uma conta única Shaverly**, com a qual poderá se autenticar e agendar em **diferentes barbearias** da plataforma. A conta global **não altera** a separação dos dados administrativos dos estabelecimentos, estabelecida na RD-005.
- **RF-013:** permitir que um cliente utilize uma única conta de acesso no Shaverly, independentemente da barbearia em que desejar agendar.
- **RF-014:** permitir que uma conta autenticada de cliente crie agendamentos em diferentes barbearias, respeitando as regras de cada estabelecimento e sem exigir nova conta para cada barbearia.
- **Modelo conceitual inicial (proposto pela IA, ainda sujeito à revisão técnica):** *conta Shaverly* é a identidade de acesso global do cliente; *cadastro de cliente da barbearia* é o registro operacional local, ao qual se associam agendamentos e serviços. A relação entre esses conceitos e as regras de vinculação ainda precisam ser especificadas antes da implementação.
- **Restrição de segurança preexistente (RD-004 e RD-005):** a existência de uma conta global não concede a funcionários de uma barbearia acesso aos dados privados de outras barbearias. Para mostrar históricos preexistentes ao titular, continuam válidas as exigências de verificação do telefone e autorização.
- **Ainda não definido:** como organizar e exibir ao cliente os históricos e agendamentos de diferentes barbearias; se haverá uma visão consolidada; como vincular registros antigos de várias barbearias sem expor dados alheios; regras de telefones reciclados/duplicados; implementação de autenticação e persistência.

### Critérios de aceitação preliminares — RD-006

1. **Dado** um cliente com conta Shaverly e agendamento na Barbearia A, **quando** desejar marcar um serviço na Barbearia B, **então** poderá utilizar a mesma conta, sem criar outra conta de acesso.
2. **Dado** um cliente autenticado, **quando** realizar agendamentos em barbearias diferentes, **então** cada agendamento deverá permanecer associado à barbearia onde foi criado.
3. **Dado** um funcionário autorizado apenas na Barbearia A, **quando** tentar obter dados internos da Barbearia B por conhecer a identidade global de um cliente, **então** não deverá receber acesso por esse motivo. *(Critério de segurança elaborado pela IA para validação humana; consistente com RD-005.)*

> **Não é uma decisão arquitetural:** este registro não escolhe banco de dados único/separado, esquema multi-tenant, microsserviços, provedor de autenticação ou mecanismos de login. Tais decisões devem ser justificadas somente quando houver informação suficiente.

## RD-009 — Cliente e dependente no agendamento pela barbearia

- **Status:** confirmado por Lucas em 28/11/2026.
- **Altera a RD-003:** no agendamento feito pela barbearia, o telefone passa a ser opcional. O nome é obrigatório e basta não estar vazio. No autoagendamento, o telefone continua obrigatório.
- **RF-019:** o telefone, quando informado, identifica um único cadastro de cliente por barbearia. Aceita-se número brasileiro com DDD, de 10 ou 11 dígitos, ignorando espaços, parênteses e traços. Número incompleto é recusado.
- **RF-020:** primeiro informa-se o telefone. Havendo cadastro, o sistema mostra o nome e pergunta se o agendamento é para essa pessoa ou para um dependente. Não havendo, pede o nome do dono do número e faz a mesma pergunta. O nome de um cadastro existente não é sobrescrito.
- **RF-021:** no agendamento para dependente, informa-se o nome dele. O agendamento fica ligado ao cadastro do responsável, e o atendimento entra no histórico do responsável, identificado com o nome do dependente. Não há cadastro próprio de dependentes.
- **RF-022:** sem telefone, informa-se apenas o nome de quem será atendido. Não se cria cadastro de cliente, o sistema avisa que o agendamento não entrará no histórico e não há vínculo posterior.
- **Não definido:** mudança de dono de um telefone e edição de cadastro.

## RD-010 — Serviços e profissionais da barbearia

- **Status:** confirmado por Lucas em 28/11/2026.
- **Altera a RD-008:** a barbearia terá tela para cadastrar serviços e vincular a eles os profissionais aptos (Sprint 2). Os profissionais continuam vindo de dados iniciais.
- **RF-023:** cada serviço tem duração estimada e preço, iguais para todos os profissionais vinculados.
- **RF-024:** a barbearia vincula a cada serviço os profissionais que podem prestá-lo. Um agendamento só aceita profissional vinculado ao serviço.

## RD-011 — Agendamento sem preferência de profissional

- **Status:** confirmado por Lucas em 28/11/2026.
- **Quando:** depois de disponibilidade e conflito de horário. Vale no autoagendamento e no agendamento pela barbearia.
- **RF-025:** na opção "sem preferência", mostrar os horários livres de todos os profissionais vinculados ao serviço e atribuir um deles ao horário escolhido.
- **RF-026:** o dono da barbearia pode ligar ou desligar a priorização do destaque. Em outra configuração, escolhe o profissional destaque de cada mês.
- **RF-027:** o destaque recebe o agendamento quando a priorização está ligada, há destaque para o mês do horário escolhido e ele está livre e apto. O destaque de um mês anterior não se repete automaticamente.
- **RF-028:** nos demais casos, vale o critério configurado: menos atendimentos (padrão) ou aleatório.
- **Contagem:** agendamentos não cancelados (marcados e concluídos) no mês do horário escolhido. Empate decidido por sorteio.
- **Configuração padrão:** sem priorização do destaque.
- **Fora:** comissão e escolha automática do destaque.
- **Não definido:** expediente, necessário para calcular horários livres, e quem exerce o papel de dono.

## RD-012 — Regras da primeira fatia e publicação

- **Status:** confirmado por Lucas em 28/11/2026.
- **RF-029:** cada agendamento tem exatamente um serviço e um profissional. Combinações como corte e barba são um serviço próprio.
- **RF-030:** o início deve estar no futuro. O agendamento grava início, fim calculado pela duração e preço do momento da marcação.
- **RF-031:** cada barbearia tem fuso horário configurável, com padrão `America/Sao_Paulo`. A tela de configuração fica para depois.
- **Temporário:** até existir login, o backend assume uma única barbearia dos dados iniciais, sem aceitar sua identificação vinda do navegador.
- **Fora da primeira fatia:** busca de cliente cadastrado (RF-003), conflito de horário, expediente e intervalos fixos. Registrar atendimento já ocorrido pertence ao fluxo de conclusão.
- **Publicação:** nada é publicado na internet antes do login. A publicação passa da Sprint 1 para a Sprint 2.
- **Ordem de corte (altera a ordem anterior):** sem preferência (RD-011), verificação de telefone, adapter Stripe e tela de serviços.

## RD-013 — Planejamento por prioridades

- **Status:** confirmado por Lucas em 28/11/2026.
- **Decisão humana:** a divisão por sprints é substituída por [prioridades de tarefas](prioridades.md), para que o plano não bloqueie o trabalho.
- **Altera a RD-012:** a publicação continua condicionada ao login, sem sprint definida. Na ordem de corte, o item "adapter Stripe" passa a ser o segundo adapter de gateway real, pois o primeiro ainda será escolhido entre os testados.
- **Datas mantidas:** sem funcionalidades novas em 06/12 e apresentação em 07/12.

## RD-014 — Expediente, disponibilidade e conflito

- **Status:** confirmado por Lucas em 28/11/2026.
- **RF-032:** cada profissional tem jornada semanal própria, com um ou mais períodos por dia. Dia sem período é folga. As jornadas vêm de dados iniciais.
- **RF-033:** o atendimento precisa caber inteiro em um período e não pode se sobrepor a outro do mesmo profissional. Começar quando o anterior termina é permitido, sem tempo de preparo.
- **RF-034:** os horários oferecidos partem do início de cada período, de 15 em 15 minutos, valor configurável por barbearia (sem tela por ora).
- **RF-035:** agenda-se de hoje até no máximo 7 dias depois, no fuso da barbearia. Hoje, apenas horários que ainda não começaram, sem antecedência mínima.
- **RF-036:** a tela oferece somente os horários livres, e o backend recusa os demais, inclusive em pedidos simultâneos. Não há encaixe.
- **Permitido:** o mesmo cliente ter agendamentos simultâneos com profissionais diferentes. *(Alterado pela RD-016.)*
- **Fora:** tela de expediente, bloqueios, feriados e férias (complementos); cancelamento e conclusão (outra entrega).

## RD-015 — Cancelamento, conclusão, falta e histórico

- **Status:** confirmado por Lucas em 28/11/2026.
- **RF-037:** o agendamento nasce **Agendado** e pode ficar **concluído**, **falta** (o cliente não apareceu) ou **cancelado** (desfeito por outro motivo). Só a barbearia faz essas mudanças.
- **RF-038:** cancela-se antes, durante ou depois do horário. Conclusão e falta são permitidas a partir do início, inclusive antes do fim, sem tolerância imposta pelo sistema.
- **RF-039:** o agendamento que passa do fim sem cancelamento nem falta é presumido concluído.
- **RF-040:** cancelamento e falta liberam o horário. Concluir antes do fim libera o tempo restante. Horários que já começaram continuam não sendo oferecidos (RD-014).
- **RF-041:** a barbearia pode trocar o resultado entre concluído, falta e cancelado sem prazo. Antes do fim, pode desfazer qualquer um deles, voltando a Agendado. A troca é recusada se o horário já estiver ocupado por outro agendamento.
- **RF-042:** nada é apagado. Guardam-se a situação atual, o momento da última alteração e, na conclusão antecipada, quando o atendimento terminou.
- **RF-046:** o término antecipado é mantido nas trocas de resultado. Voltar a concluído reaproveita esse horário e não reocupa o tempo liberado. Voltar a Agendado o descarta.
- **RF-043:** a barbearia vê uma agenda por dia, que abre em hoje e permite datas passadas e futuras.
- **RF-044:** a barbearia consulta o histórico pelo telefone: nome do cadastro e agendamentos concluídos, faltas e cancelados, do responsável e dos dependentes, com data, serviço, profissional e preço. Agendamento sem telefone não aparece (RD-009).
- **RF-045:** o cancelamento pede confirmação antes de ser gravado.
- **Complementa a RD-011:** a falta não conta no critério de menos atendimentos.
- **Atendimento sem agendamento:** fica fora. O barbeiro só atende quem puder ser registrado pela tela.
- **Fora:** multa, bloqueio de cliente, motivo do cancelamento e lista de todas as alterações.
- **Intenção para o login (a detalhar antes do código; o cancelamento pelo cliente foi definido na RD-017):** logins de dono, barbeiro e cliente, além de um login da barbearia, que fica conectado no estabelecimento, agenda e cancela e pergunta quem está cancelando. Cada mudança de situação passará a guardar se foi feita pelo cliente ou pela barbearia.
- **Não definido:** permissões de cada login e identificação da pessoa no login compartilhado.

## RD-016 — Reservas simultâneas do mesmo cliente

- **Status:** confirmado por Lucas em 30/11/2026.
- **Altera a RD-014:** o mesmo cliente deixa de poder ter reservas simultâneas livremente. **Altera a RD-009 (RF-020):** no lugar da pergunta obrigatória, a reserva é do titular por padrão.
- **RF-047:** o titular (dono do telefone) não pode ter reservas que se sobreponham, mesmo parcialmente. Começar quando a outra termina é permitido.
- **RF-048:** dependentes podem ter reservas simultâneas entre si e com o titular. Os nomes não são comparados.
- **RF-049:** um cadastro tem no máximo 4 reservas no mesmo instante, contando a do titular.
- **RF-050:** contam as reservas agendadas e concluídas (a concluída antes do fim, só até o término). Canceladas e faltas não contam. A troca ou o desfazer de uma situação é recusado se violar a RF-047 ou a RF-049.
- **RF-051:** a caixa "É para um dependente" vem desmarcada e só aparece com telefone. Marcada, exige o nome do dependente.
- **RF-052:** se o titular já tiver reserva no horário escolhido e a caixa estiver desmarcada, a tela mostra essa reserva e pergunta se a nova é para um dependente. "Sim" marca a caixa e mantém o horário; "não" desmarca o horário. Desmarcar a caixa repete a pergunta. Com o limite atingido, a tela avisa e desmarca o horário, sem perguntar.
- **Alcance:** vale por barbearia. Agendamentos sem telefone ficam fora. Não há exceção forçada. Reservas já gravadas permanecem.
- **Complementa a RF-036:** a lista continua mostrando os horários livres do profissional; as regras do cliente são avisadas na escolha e verificadas ao salvar.

## RD-017 — Área do cliente

- **Status:** confirmado por Lucas em 30/11/2026.
- **Resolve a Q-007:** o cliente vê seus agendamentos e históricos separados por barbearia. Não há visão consolidada.
- **Altera a RD-004:** a primeira versão não verifica o telefone, e a RF-009 e a RF-010 ficam suspensas. **Altera a RD-008:** a área do cliente entra no MVP, e a verificação de telefone, inclusive a simulada, fica para uma versão futura. **Altera a RD-015:** o cliente passa a cancelar.
- **RF-053:** depois do login, o cliente vê a lista das barbearias cadastradas. Ao escolher uma, vê os próximos agendamentos e o histórico (concluídos, faltas e cancelados) nela.
- **RF-054:** a conta tem no máximo uma barbearia favorita, guardada na conta e selecionada automaticamente no login. Pode ser trocada ou removida, e abrir outra barbearia não a muda. Sem favorita, o login abre na lista. Barbearia sem registros do cliente informa isso.
- **RF-055:** cada telefone pertence a uma única conta.
- **RF-056:** o cliente vê todos os agendamentos do cadastro com o seu telefone, inclusive os criados pela barbearia, os anteriores à conta e os dos dependentes.
- **RF-057:** cada item mostra data, horário, serviço, profissional, preço, situação e o nome do dependente, se houver.
- **RF-058:** o cliente pode cancelar os próprios agendamentos e os dos dependentes, somente antes do início, sem antecedência mínima. O cancelamento pede confirmação e o cliente não o desfaz. A barbearia continua podendo desfazer (RF-041).
- **RF-059:** o sistema registra se o cancelamento foi feito pelo cliente ou pela barbearia, e a agenda mostra isso.
- **RF-060:** o cliente pode agendar para um dependente pela própria conta, com as regras da RD-016.
- **Versão futura:** a verificação do telefone será feita no cadastro da conta. Contas já criadas verificam o número no próximo login, antes de ver o histórico anterior.
- **Risco aceito:** sem verificação, quem criar uma conta com o telefone de outra pessoa verá os agendamentos dela, com serviços, preços e nomes de dependentes, poderá cancelá-los e impedirá o dono do número de se cadastrar. Vale também para clientes reais. A IA recomendou restringir o uso a dados fictícios, e Lucas optou por aceitar o risco. Implicações legais (LGPD) não foram analisadas.
- **Ordem de corte:** com falta de tempo, corta-se primeiro a favorita e depois a consulta com o cancelamento.
- **Não definido:** fluxo de cadastro e login e posição desta área na ordem de corte em relação às demais entregas.

### Critérios de aceitação preliminares — RD-017

1. **Dado** um cliente com agendamentos em duas barbearias, **quando** escolher uma, **então** verá somente os dessa barbearia.
2. **Dado** um cadastro criado pela barbearia, **quando** uma conta for criada com o mesmo telefone, **então** verá os agendamentos desse cadastro.
3. **Dado** um telefone já usado por uma conta, **quando** alguém tentar criar outra com ele, **então** o cadastro será recusado.
4. **Dado** um agendamento do cliente ou de um dependente que ainda não começou, **quando** o cliente confirmar o cancelamento, **então** o horário será liberado e a agenda mostrará que o cliente cancelou.
5. **Dado** um agendamento que já começou ou pertence a outro cadastro, **quando** o cliente tentar cancelá-lo, **então** o backend recusará.

## RD-018 — Login da equipe e perfis de acesso

- **Status:** confirmado por Lucas em 30/11/2026. Especificação na [issue #39](https://github.com/lucasokwok/shaverly/issues/39).
- **Altera a RD-015:** não se pergunta nem se registra qual pessoa fez cada ação. **Altera a RD-011:** comissão e dashboard de desempenho passam a ser entregas futuras.
- **RF-061:** a primeira entrega de login atende a equipe da barbearia, com e-mail e senha. Ficam para depois Google, verificação de e-mail, tela de cadastro e recuperação de senha.
- **RF-062:** há três perfis de equipe: dono, subconta (a tela que fica conectada na barbearia) e barbeiro. Cada conta pertence a uma única barbearia.
- **RF-063:** o dono tem acesso a tudo da própria barbearia e pode ser também barbeiro, ligado a um profissional.
- **RF-064:** a subconta agenda, altera situações, vê a agenda de todos e consulta o histórico por telefone. Não acessa configurações, faturamento nem comissões.
- **RF-065:** o barbeiro, ligado a um profissional, vê somente a própria agenda, com o telefone do atendido, e altera a situação dos próprios atendimentos. Não agenda nem consulta o histórico.
- **RF-066:** sem tela de convites, um comando cria as contas, com e-mails fictícios e senhas em variáveis de ambiente.
- **RF-067:** conta não liberada não entra: permanece no login, com mensagem genérica, e a sessão é encerrada. Retirada a liberação, o pedido seguinte é recusado.
- **RF-068:** a pessoa permanece conectada até sair ou a sessão expirar.
- **RF-069:** permissões e isolamento são verificados no backend. Uma segunda barbearia fictícia demonstra o isolamento.
- **RF-070:** um comando retira a liberação de uma conta pelo e-mail. Confirmado por Lucas em 01/12/2026 ([issue #43](https://github.com/lucasokwok/shaverly/issues/43)).
- **Serviço de login:** Neon Auth, condicionado a um teste de até meio dia. Se falhar, a alternativa é o Better Auth no nosso backend, após consulta a Lucas.
- **Local:** banco no Docker e login em um projeto de desenvolvimento no Neon. Não há atalho para entrar sem login.
- **Conta de cliente (entrega futura):** o telefone é pedido logo após criar a conta e é obrigatório. Dono e barbeiro podem usar a mesma conta como cliente; a subconta nunca é cliente.
- **Ordem das entregas:** login da equipe, isolamento e publicação, autoagendamento, área do cliente, assinaturas, dashboard e comissão, complementos. Define a posição que a RD-017 deixou em aberto.
- **Ideia de baixa prioridade:** benefícios como quatro cortes grátis no mês, com regras e beneficiário a definir.
- **Risco:** sem verificação de e-mail, o acesso depende de as contas serem criadas pelo comando antes da liberação e da publicação.
- **Não definido:** regras de comissão, indicadores do dashboard, benefícios, tela de convites e recuperação de senha.

## RD-019 — Conta de cliente, autoagendamento e busca no balcão

- **Status:** decidido por João em 02/12/2026, por `/grill-me`. Especificação na [issue #56](https://github.com/lucasokwok/shaverly/issues/56). Lucas revisa no PR.
- **Resolve a RD-017:** define o fluxo de cadastro e login do cliente. **Altera a RD-018:** nome e telefone são pedidos na própria criação da conta, não depois. **Altera a RD-009:** o cadastro feito no balcão exige nome e pelo menos um entre telefone e e-mail, e a busca de três campos substitui o começo pelo telefone (RF-020).
- **RF-071:** a conta de cliente exige nome completo, e-mail (o login), telefone e senha. Sem nome e telefone, a pessoa agenda pelo balcão. E-mail e telefone são únicos entre as contas, mas nenhum dos dois é a chave do cliente: a chave é um identificador interno, e o telefone poderá ser trocado no futuro.
- **RF-072:** antes de criar a conta, o sistema confere se o telefone é válido (RF-019) e se o e-mail e o telefone estão livres. Se a gravação de nome e telefone falhar depois de criada a conta no serviço de login, o próximo login pede esses dados antes de qualquer outra tela.
- **Risco aceito na RF-072:** a conferência antecipada é uma rota aberta, e alguém poderia descobrir se um e-mail ou telefone já tem conta. Para reduzir, a resposta é genérica ("e-mail ou telefone já cadastrado"), sem dizer qual. O serviço de login já revela o e-mail ao recusar um cadastro repetido. Decidido por João em 02/12/2026.
- **Altera a RF-067:** uma conta sem liberação e sem dados de cliente passa a ver a tela de completar os dados, em vez da mensagem de conta sem acesso. Vale também para quem teve a liberação da equipe retirada: as rotas da equipe continuam recusadas, mas a pessoa pode virar cliente.
- **RF-073:** a mesma tela de login atende cliente e equipe. O cliente vai à lista de barbearias; dono, subconta e barbeiro, às telas da equipe.
- **RF-074:** o cliente lista as barbearias e, na escolhida, vê serviços, profissionais e horários livres e agenda para si, com as regras da RD-014 e da RD-016. Não vê agenda, histórico nem dados de outros clientes, e não altera situações. O backend verifica.
- **RF-075:** no primeiro agendamento da conta em uma barbearia, procura-se ali o cadastro com o mesmo telefone e, não havendo, com o mesmo e-mail. Achando, a conta se liga a ele pela chave, sem trocar o nome. Não achando, cria-se um cadastro ligado à conta, sem histórico. Depois, o cliente é encontrado pela ligação. Se telefone e e-mail apontarem para cadastros diferentes, vale o do telefone, e o outro fica sem ligação. A ligação direta só acontece com o login do próprio cliente.
- **RF-076 (busca no balcão):** a tela de agendamento da barbearia tem três campos de busca: nome completo, telefone e login (e-mail). A partir de 3 caracteres, a lista é filtrada enquanto se digita, por trecho, combinando com E os campos preenchidos e ignorando maiúsculas, acentos e caracteres especiais. Cada resultado mostra os três dados (login vazio para quem não tem conta). A escolha é o clique de quem atende. A busca procura só nos clientes daquela barbearia.
- **RF-077:** sem resultado, um botão oferece cadastrar um novo cliente, com nome e e-mail e/ou telefone. A caixa "É para um dependente" e o agendamento só com o nome (RF-022) continuam.
- **Nota de 03/12/2026 (João, por `/grill-me`, [issue #56](https://github.com/lucasokwok/shaverly/issues/56)):** por enquanto, a ligação da RF-075 procura só pelo telefone, pois o cadastro da barbearia ainda não guarda e-mail. A procura pelo e-mail entra com a RF-077, quando o cadastro passar a ter e-mail. **Futuro:** a duração do serviço poderá variar por profissional (hoje é única, RF-023); não definido.
- **Ordem:** primeiro a conta e o autoagendamento para si; depois a busca no balcão, que é a primeira a ser cortada se faltar tempo.
- **Futuro próximo:** equipe (dono e barbeiro) usando a mesma conta como cliente.
- **Versão futura:** busca na base completa quando a da barbearia não achar ninguém, só com telefone ou e-mail completo, mostrando o nome mascarado; a ligação e os demais dados dependem da aprovação na conta do cliente, para que uma barbearia não obtenha dados de clientes de outra. Depende da área do cliente.
- **Fora:** dependente pelo cliente (RF-060), área do cliente e "sem preferência", que são outros itens das prioridades; verificação de e-mail ou telefone.
- **Não definido:** regras da troca de telefone (atualizar os cadastros nas barbearias? e se o novo número já tiver cadastro?) e como juntar dois cadastros de uma mesma pessoa.

## RD-020 — Conferência antes do cadastro só pelo telefone

- **Status:** decidido por Lucas em 04/12/2026 ([issue #77](https://github.com/lucasokwok/shaverly/issues/77)).
- **Altera a RF-072:** antes de criar a conta, o sistema confere se o telefone é válido e está livre. O e-mail repetido é recusado pelo próprio serviço de login, e a tela mostra a mesma mensagem genérica. A rota aberta deixa de revelar se um e-mail tem conta.
- **Por quê:** separar as responsabilidades, sem repetir no sistema o que o serviço de login já faz. No Neon Auth, o mesmo e-mail com outra combinação de maiúsculas também foi recusado (422), em 04/12/2026.
- **Continua:** o e-mail guardado na conta de cliente permanece único no banco, para identificar cada pessoa em uma eventual troca do serviço de login. Um serviço novo precisa recusar e-mail repetido.

## RD-021 — Ligação pelo e-mail e ficha criada no balcão

- **Status:** decidido por Lucas em 04/12/2026 ([issue #83](https://github.com/lucasokwok/shaverly/issues/83)).
- **Confirma a RF-075:** não havendo ficha com o telefone da conta, ela se liga à ficha com o mesmo e-mail.
- **Risco aceito:** o serviço de login não confirma o e-mail. Quem criar uma conta com o e-mail de outra pessoa, ainda sem conta, verá o histórico da ficha com esse e-mail na barbearia e poderá cancelar os agendamentos. A IA recomendou ligar somente pelo telefone.
- **Altera a RF-077:** o cliente cadastrado no balcão exige nome e telefone; o e-mail é opcional. Ficha só com e-mail fica fora.

## RD-022 — Sem ligação por e-mail; cliente novo no balcão

- **Status:** decidido por Lucas em 04/12/2026 ([issue #87](https://github.com/lucasokwok/shaverly/issues/87)).
- **Revoga** a ligação pelo e-mail da RF-075 e a confirmação dela na RD-021: a ficha e o histórico são encontrados unicamente pelo telefone. O risco aceito na RD-021 deixa de existir.
- **Por quê:** a ligação por e-mail trazia complexidade que a equipe não quer.
- **Altera a RF-077 e a RD-021:** o cliente cadastrado no balcão tem somente nome e telefone, ambos obrigatórios. A ficha não guarda e-mail. Telefone que já tem ficha na barbearia é recusado, sem alterá-la.
- **Continua:** o campo de login da busca (RF-076) encontra quem tem conta.

## RD-023 — Planos com serviços inclusos, assinatura e dependente no autoagendamento

- **Status:** decidido por Lucas em 04/12/2026, por `/grill-me`. Construído por inteiro em 05/12/2026 ([prioridades](prioridades.md)).
- **Resolve a RD-007:** define benefícios, taxa, atraso, cancelamento e reembolso.
- **RF-078:** só o dono cria planos, em tela: nome, preço mensal, descrição e os serviços cadastrados inclusos. O plano não é editado, apenas desativado: não aceita novas assinaturas, e as existentes continuam com o mesmo preço.
- **Complemento à RF-078 (Lucas, 04/12/2026, [issue #95](https://github.com/lucasokwok/shaverly/issues/95)):** o plano exige nome, preço maior que zero e ao menos um serviço com quantidade maior que zero; a descrição é opcional. Um plano desativado pode ser reativado. Os planos são listados do menor para o maior preço.
- **Complemento à RF-078 (Lucas, 05/12/2026, [issue #144](https://github.com/lucasokwok/shaverly/issues/144)):** o plano desativado some da lista do cliente. Para quem já assinou, nada muda, e uma assinatura pendente continua e ainda pode ser paga. O dono vê todos numa lista só, do menor para o maior preço, com "Desativado" e "Reativar" no desativado e "Desativar" nos ativos, sem confirmação. A reativação devolve o mesmo plano.
- **RF-079:** cada serviço do plano tem uma quantidade por ciclo para o titular e outra para dependentes (zero não inclui). A cota dos dependentes é uma só, dividida entre todos, sem limite de pessoas, e não passa do titular para eles nem o contrário.
- **Pagamento simulado (Lucas, 04/12/2026, [issue #99](https://github.com/lucasokwok/shaverly/issues/99)):** com o adapter falso, uma tela do próprio sistema tem os botões **Aprovar** e **Recusar**, sem campos de cartão, ativada somente por variável de ambiente. O cliente vê os planos na barbearia escolhida; sem planos, a seção não aparece.
- **Complemento à RF-082 (Lucas, 04/12/2026, [issue #101](https://github.com/lucasokwok/shaverly/issues/101)):** o primeiro pagamento recusado mantém a assinatura pendente, e o cliente pode tentar de novo; "em atraso" vale só para quem já foi ativo. A assinatura guarda o preço do plano no momento da contratação.
- **Carteira no gateway (Lucas, 04/12/2026, [issue #103](https://github.com/lucasokwok/shaverly/issues/103)):** para o split, a carteira da barbearia será um campo dela, preenchido pelos dados iniciais a partir de uma variável de ambiente, sem tela. Será construído com o adapter Asaas.
- **Complemento à RF-083 ([issue #109](https://github.com/lucasokwok/shaverly/issues/109)):** no Asaas, o ciclo vai do vencimento da cobrança paga ao mesmo dia do mês seguinte, pois o próximo vencimento informado na assinatura já está uma cobrança à frente. Checkout vencido ou cancelado cancela a pendente.
- **RF-080:** só o cliente logado assina, com no máximo uma assinatura em andamento por barbearia. Sem ficha na barbearia, a ligação segue a do autoagendamento, pelo telefone.
- **RF-081:** a taxa do Shaverly é de 10%, igual para todas as barbearias, configurada no servidor. No Asaas, incide sobre o valor líquido.
- **RF-082:** a assinatura é **pendente**, **ativa**, **em atraso** ou **cancelada**. Só o evento do gateway a ativa; voltar da página de pagamento não ativa. Uma pendente pode ser abandonada, e o cliente tenta de novo.
- **RF-083:** o ciclo vai do pagamento confirmado até a próxima cobrança informada pelo gateway (28 a 31 dias). Substitui os 30 dias fixos, considerados antes na mesma conversa. O saldo não acumula, e vale o ciclo da data do atendimento.
- **RF-084:** o uso é descontado ao agendar, no balcão ou pelo cliente. Cancelar devolve, falta consome, e desfazer um cancelamento ou uma falta recalcula. Agendamentos anteriores à assinatura não entram.
- **RF-085:** o benefício é aplicado automaticamente, e o agendamento aparece como "pelo plano". Sem saldo, ou com serviço fora do plano, agenda-se como avulso, com aviso antes de confirmar.
- **Complemento à RF-083 a RF-086 (Lucas, 04/12/2026, [issue #113](https://github.com/lucasokwok/shaverly/issues/113)):**
  - O ciclo é comparado por dia, no fuso da barbearia, do início até a véspera da próxima cobrança.
  - Com a assinatura ativa, um atendimento do ciclo seguinte já conta na cota dele, presumindo o pagamento.
  - Um agendamento avulso nunca vira "pelo plano", nem quando um uso é liberado. No "pelo plano", o texto aparece no lugar do preço, que continua gravado.
  - **Cancelamento por falta de pagamento (Lucas, 04/12/2026, [issue #117](https://github.com/lucasokwok/shaverly/issues/117)). Altera a RF-086.** Quando o gateway avisa o não pagamento, os agendamentos pelo plano a partir do fim do ciclo pago são cancelados se não houver confirmação até 2h antes do início; com o aviso a menos de 2h, na hora. Sem aviso, nada muda. Ninguém desfaz esse cancelamento, e um pagamento posterior não restaura. Os avulsos e os do ciclo pago continuam. Sem tarefa agendada, o cancelamento é aplicado na primeira consulta ou alteração da agenda depois do limite.
  - O que já tinha começado quando o aviso chegou continua no histórico, como "pelo plano · não pago", e volta a "pelo plano" se o pagamento chegar. A indicação é calculada pelo ciclo atual: some se um mês nunca for pago e um posterior for.
  - O cliente vê no sistema os agendamentos ameaçados e o horário limite de cada um, sem e-mail nem WhatsApp.
  - **Complemento (Lucas, 05/12/2026, [issue #120](https://github.com/lucasokwok/shaverly/issues/120)):** a agenda do dia também mostra "pelo plano · não pago", sem preço; no histórico e em "meus agendamentos", com o preço. O horário limite aparece só para o cliente. No pagamento simulado, a assinatura ativa tem "Simular recusa da próxima cobrança" e a em atraso, "Simular pagamento".
  - A equipe (dono, subconta e barbeiro) continua podendo desfazer um cancelamento comum. Se o agendamento era pelo plano e a cota já foi toda usada, o desfazer é recusado. Em atraso, também é recusado para data fora do ciclo pago. Com a assinatura ativa, um atendimento do ciclo anterior (o mês antes do atual) é conferido na cota dele; mais antigo, é recusado ([issue #115](https://github.com/lucasokwok/shaverly/issues/115)).
  - **Aviso e saldo (Lucas, 05/12/2026, [issue #122](https://github.com/lucasokwok/shaverly/issues/122)). Complementa a RF-085.** Recebe aviso antes de confirmar, no autoagendamento e no balcão, quem tem assinatura ativa ou em atraso. Escolhido o horário, a tela diz "Este agendamento está incluso no plano." (texto trocado por Lucas na [issue #133](https://github.com/lucasokwok/shaverly/issues/133); antes, "sai pelo plano") ou que será avulso, com preço e motivo (sem saldo, serviço não incluído, data fora do ciclo ou pagamento em atraso), sem clique extra. A confirmação mostra o que foi gravado.
  - O saldo aparece para o cliente em "Minha assinatura" e para a equipe no novo agendamento, depois de escolhido o cliente: somente o do ciclo pago atual, separado entre titular e dependentes. Em atraso, no lugar das quantidades, "Pagamento em atraso: novos agendamentos saem avulsos" ([issue #126](https://github.com/lucasokwok/shaverly/issues/126)).
- **RF-086:** sem carência: em atraso não gera novos benefícios até o pagamento ser confirmado. Os agendamentos já marcados pelo plano continuam.
- **RF-087:** o cliente cancela quando quiser, com confirmação. As cobranças param, a situação vira cancelada na hora, e o saldo vale até o fim do ciclo já pago. Não há reembolso pelo sistema.
  - **Complemento à RF-087 (Lucas, 05/12/2026, [issue #139](https://github.com/lucasokwok/shaverly/issues/139)):** só o cliente cancela a própria assinatura, ativa ou em atraso. A confirmação lista antes os agendamentos que serão cancelados: os pelo plano a partir do fim do ciclo pago que ainda não começaram. Eles ficam como "Cancelado pelo fim da assinatura", e ninguém desfaz. Até o fim do ciclo pago, novos agendamentos dentro dele saem pelo plano, "Minha assinatura" mostra "Cancelada · saldo até" a data, e o cliente não assina outra na mesma barbearia. Cancelando em atraso, o que já aconteceu sem pagamento continua "pelo plano · não pago".
- **RF-088:** o dono vê os assinantes, com nome, plano e situação. Subconta e barbeiro não veem.
  - **Complemento (Lucas, 05/12/2026, [issue #147](https://github.com/lucasokwok/shaverly/issues/147)):** entram as assinaturas ativas, em atraso e canceladas com o ciclo pago em curso, com nome, telefone, plano, preço que o assinante paga, situação e data do ciclo, só para consulta e sem totais. Fica em "Assinantes", abaixo de "Planos", ordenada por nome (padrão), vencimento mais próximo (a data da linha, com os já vencidos no topo), situação (em atraso, ativa, cancelada) ou plano (menor preço pago primeiro). Empates seguem o nome.
- **RF-060 (dependente no autoagendamento, [issue #93](https://github.com/lucasokwok/shaverly/issues/93)):** o cliente marca "É para um dependente" e informa o nome, com as regras da RD-016. Não há lista salva de dependentes.
- **Ordem (revista por Lucas em 04/12/2026, [issue #97](https://github.com/lucasokwok/shaverly/issues/97)):** dependente no autoagendamento, plano na tela do dono, plano visto pelo cliente, assinatura com adapter falso, adapter Asaas com *webhook*, consumo das cotas e, por último, desativar e reativar planos e a lista de assinantes.
- **Corte, na falta de tempo:** de trás para a frente nessa ordem.
- **Risco:** o controle de benefícios aumenta o escopo a um dia do fim das funcionalidades; o adapter real e o *webhook* podem ficar de fora.
- **Não definido:** reajuste de preço e troca de plano.

## RD-024 — Serviços do dono, comissão por serviço e dashboard

- **Status:** decidido por Lucas em 05/12/2026, por `/grill-me`. **Altera a RD-008** (tela de serviços e vínculo) e traz a tela dos complementos para junto da comissão.
- **Ordem das fatias:** serviços com comissões e barbeiros ([issue #151](https://github.com/lucasokwok/shaverly/issues/151)); dashboard em tabela; criar e editar serviços, que é a primeira a cair se faltar tempo.
- **Serviços:** só o dono. Cada serviço tem uma porcentagem para o atendimento avulso e outra para o "pelo plano", inteiras de 0 a 100, começando em 0, sobre o preço gravado no agendamento. O dono marca quais profissionais já cadastrados o realizam. Sem nenhum, o serviço não aparece para agendar, e continua disponível para planos; desmarcar não cancela agendamentos. Excluir ou desativar serviço e cadastrar profissional ficam fora.
- **Criar e editar:** nome obrigatório e sem repetir na barbearia, duração de 1 a 480 minutos e preço maior que zero. Agendamentos já marcados mantêm preço e término ([issue #160](https://github.com/lucasokwok/shaverly/issues/160)). O nome é comparado sem diferenciar maiúsculas, minúsculas e espaços nas pontas; renomear vale também para os atendimentos passados e os planos. O serviço novo nasce com comissões em 0 e sem barbeiro. Nome, duração e preço são salvos no mesmo "Salvar" das comissões e dos barbeiros, e uma recusa não grava nada.
- **Comissão:** ganha quem realiza o serviço. Contam só os concluídos, inclusive os presumidos. O "pelo plano · não pago" também gera comissão, pela porcentagem do plano: a barbearia assume o prejuízo (Lucas, 05/12/2026, [issue #154](https://github.com/lucasokwok/shaverly/issues/154); altera a decisão anterior, de não gerar até o pagamento). Mudar uma porcentagem recalcula os períodos passados.
- **Dashboard:** o dono vê todos os profissionais e o total; o barbeiro, somente os próprios números; a subconta não vê. Mostra o mês atual inteiro por padrão, ou os últimos 7, 15 ou 30 dias contando hoje, ou entre duas datas incluídas, no fuso da barbearia. Uma linha por profissional com atendimentos no período: atendimentos, valor dos serviços, comissão dos avulsos, comissão pelo plano e total, com linha de total ([issue #154](https://github.com/lucasokwok/shaverly/issues/154)). Cada atendimento é arredondado ao centavo.
- **Gráficos:** o dashboard deve ter, numa entrega seguinte; o conteúdo será decidido com a tabela pronta.

## RD-025 — Financeiro da barbearia: recebidos, a receber, atraso e comissões

- **Status:** decidido por Lucas em 05/12/2026, por `/grill-me`. **Somente o backend** agora; as telas e o gráfico de barras ficam para depois. Complementa a RD-024. Em 06/12/2026, João pediu a tela do dono, para o front acompanhar o backend ([issue #210](https://github.com/lucasokwok/shaverly/issues/210)); o gráfico continua fora, e a comissão por barbeiro aparece em tabela.
- **Pagamentos:** cada mensalidade confirmada pelo gateway fica gravada, uma por ciclo. As assinaturas que já existiam ganham o pagamento do último ciclo pago; as renovações anteriores não foram guardadas ([issue #163](https://github.com/lucasokwok/shaverly/issues/163)).
- **Cards:** recebido via plano (mensalidades confirmadas, pelo dia em que começa o ciclo); recebido via avulso (preços dos avulsos concluídos, presumidos pagos no balcão); a receber (a próxima cobrança de cada assinatura ativa, uma só e sem pendentes, e os avulsos marcados ainda não concluídos, separados); mensalidades em atraso (a cobrança não paga de cada assinatura em atraso, qualquer que seja o período); comissão a pagar (todos os concluídos, sem controle do que já foi quitado); e a comissão por barbeiro, para o gráfico de barras. O "pelo plano · não pago" não entra nos recebidos e gera comissão.
- **Períodos:** mês atual (padrão), ano atual ou um escolhido, últimos 7, 15 ou 30 dias, ou entre duas datas de até 366 dias, no fuso da barbearia.
- **Valores:** brutos, sem calcular taxas. Perto dos cards com mensalidades, o lembrete: "Valor bruto. Taxas do Shaverly e do meio de pagamento não inclusas".
- **Acesso:** somente o dono.

## RD-026 — Sem preferência, destaque, barbeiros e fotos

- **Status:** decidido por Lucas em 05/12/2026, por `/grill-me`. Complementa a RD-011. Da prioridade 6 entra só o agendamento sem preferência com destaque; segundo adapter de gateway, benefícios, WhatsApp e as telas dos gráficos ficam fora.
- **Ordem:** sem preferência; destaque; barbeiros e escala; convite por e-mail; agenda de 7 dias do barbeiro; fotos. Cada item completo antes do próximo, cortando de trás para a frente.
- **Sem preferência** ([issue #166](https://github.com/lucasokwok/shaverly/issues/166)): é a primeira opção de profissional, sem vir marcada. Contam no critério "menos atendimentos" somente os agendados e concluídos do mês do horário; falta e cancelado não. Ocupado o escolhido por outro pedido, tenta-se outro livre. O agendamento não fica marcado, e a confirmação diz quem foi atribuído.
- **Destaque** ([issue #170](https://github.com/lucasokwok/shaverly/issues/170)): na seção "Sem preferência" do dono há o critério, "Priorizar o destaque" (começa desligado) e uma lista única "Destaque", com todos os barbeiros e "Nenhum". A escolha vale na hora e fica até o dono trocar, sem escolha por mês e sem histórico. **Altera a RF-026 e a RF-027** (Lucas, 05/12/2026), em que o destaque era de cada mês e não se repetia.
- **Barbeiros** ([issue #174](https://github.com/lucasokwok/shaverly/issues/174); o e-mail vem com o convite): o dono cadastra o nome, obrigatório e sem repetir na barbearia, pode corrigi-lo, e define a escala semanal de cada um, inclusive dos atuais, com até dois turnos por dia, o segundo depois do fim do primeiro; o novo vem com o horário padrão, e é permitido não ter nenhum dia. Mudar a escala não cancela agendamentos. Folgas por data e férias ficam fora.
- **Convite por e-mail** ([issue #178](https://github.com/lucasokwok/shaverly/issues/178)): o e-mail não pode ter sido usado na Shaverly, e a recusa diz isso ao dono. O sistema não envia nada: o dono avisa o barbeiro por fora. O acesso é dado somente quando a conta é criada com o e-mail, pelo botão "Sou barbeiro convidado", com e-mail e senha, sem telefone. O cadastro de cliente com um e-mail convidado é recusado com a mensagem genérica. Enquanto pendente, o dono troca o e-mail ou cancela, e o convite não expira. Remover o acesso de um barbeiro fica fora. **Risco aceito por Lucas:** sem verificação de e-mail, quem souber o endereço e criar a conta antes do barbeiro entra no lugar dele. O convite do Neon Auth (beta, exige verificação de e-mail) fica para avaliar depois.
- **Agenda de 7 dias** ([issue #183](https://github.com/lucasokwok/shaverly/issues/183)): só os agendados do barbeiro, de hoje aos 6 dias seguintes, por dia. A comissão a receber é a dos concluídos no mês atual, sem previsão. É uma seção acima da agenda por dia, que continua igual; mostra sempre os 7 dias, sem botões, e somente o perfil barbeiro a vê, não o dono ligado a um profissional (Lucas, 05/12/2026).
- **Fotos** ([issue #185](https://github.com/lucasokwok/shaverly/issues/185)): o dono envia, troca ou remove JPG, PNG ou WebP, reduzida a um quadrado pequeno e guardada no banco. Escolhe-se o profissional pela foto e o primeiro nome (completo se repetido; a inicial sem foto), no autoagendamento e no balcão, e o destaque recebe uma estrela, mesmo com a prioridade desligada. Arquivo de até 5 MB, recortado pelo centro e reduzido no navegador a 256×256; o servidor confere o formato e o tamanho, sem reprocessar. O primeiro nome é repetido se outro barbeiro da barbearia tiver o mesmo. Remover não pede confirmação (Lucas, 05/12/2026).

## RD-027 — Conta do balcão gerada pelo dono

- **Status:** decidido por Lucas em 06/12/2026, por `/grill-me` ([issue #243](https://github.com/lucasokwok/shaverly/issues/243)). **Somente o backend** no primeiro PR; a aba "Preferências" do dono veio na [issue #249](https://github.com/lucasokwok/shaverly/issues/249). Complementa a RF-066: o comando `npm run contas:criar` não muda, e a subconta que ele cria continua como está.
- **Uma só subconta por barbearia,** gerada somente pelo dono. A barbearia que já tem uma, inclusive a criada pelo comando, não gera outra. Sem convite, troca de e-mail ou senha, remoção nem limite de gerações; quem perde a senha usa `npm run contas:retirar` e gera outra conta, com outro e-mail.
- **E-mail sintético,** que não precisa existir: `balcao.<nome da barbearia>@shaverly.com.br`, com o nome em minúsculas, sem acento, só letras e números, até 40 caracteres, e `barbearia` se não sobrar nada. Se já estiver em uso (cliente, equipe, convite ou login), acrescenta `2`, `3` e assim por diante.
- **Senha de 8 caracteres** de letras e números, sem os que se confundem (`0 O 1 l I`), sorteada com `crypto.randomInt`. É devolvida **uma única vez**, na resposta da geração, sem cache (`Cache-Control: no-store`). Não é guardada nem registrada em log (ADR 0007); a consulta devolve só o e-mail.
- **Falha do login:** se o login estiver indisponível ou recusar o cadastro, nada é liberado nem devolvido, e o dono tenta de novo (502 `login-indisponivel`).
- **Mínimo de senha do Neon Auth: não verificado.** A documentação do Better Auth dá 8 como padrão e o código usa 8 (`SENHA_MINIMA`); se o projeto exigir mais, o cadastro é recusado e o dono vê a mensagem de tentar de novo, até a constante subir. O teste no projeto de desenvolvimento não foi feito, porque criaria uma conta de verdade no serviço de login.
- **Sem ADR:** nada de arquitetura muda; a conta é criada pelo mesmo `/sign-up/email` que o `criarContas` e o aceite de convite usam.

## RD-028 — Datas em dd/mm/aaaa, botões de dia, filtro, gráfico, grade e landing

- **Status:** decidido por Lucas em 06/12/2026, por `/grill-me` (issues #258 a #267). Altera as decisões 1, 11 e 33 de `docs/design/sistema.md`, que deixavam a landing, a grade de agenda e os gráficos para depois, e a RD-025, que deixava o gráfico de barras de fora.
- **Datas:** todo campo de data é digitado em `dd/mm/aaaa`, em texto com máscara e validação, sem o calendário do navegador (que não garante o formato). Por dentro continua a data ISO. As datas por extenso levam o ano.
- **Cliente:** o dia do agendamento é escolhido em 8 botões (hoje e os 7 seguintes, a regra de antecedência não muda). Domingo e dias sem expediente continuam clicáveis e mostram "Nenhum horário livre neste dia". O balcão mantém o campo de data.
- **Filtro:** dono e balcão filtram a Agenda e o Histórico por barbeiro ("Todos" é o padrão). O Dashboard já separa por barbeiro.
- **Gráfico de barras** no Dashboard, em SVG próprio e sem biblioteca: o dono vê uma barra por barbeiro (valor dos serviços); o barbeiro, uma barra por dia do período (exige o valor por dia no backend).
- **Grade de agenda:** alternador "Lista | Grade", com a lista como padrão. A grade tem linhas de 30 minutos, uma coluna por barbeiro no dia (dono e balcão) ou por dia nos próximos 7 dias (barbeiro), com altura proporcional à duração. A API passa a devolver o `fim`.
- **Landing page** em `/sobre`, estática, sem CDN e sem a abertura 3D (que segue pausada), com o botão "Conheça o Shaverly" no login e o link "Entrar" de volta.

## Pergunta de descoberta — Q-007

**Na conta única do cliente, seus próprios agendamentos e históricos de atendimentos de diferentes barbearias deverão aparecer em uma visão consolidada ou separados por barbearia?**

**Status:** resolvida em 30/11/2026 pela RD-017 (separados por barbearia). É uma decisão de experiência e permissão de visualização do **próprio cliente**, não uma autorização para compartilhar cadastros administrativos entre estabelecimentos.

## Referências às aulas

- **Aula 3 — Beyond the Code Factory:** requisitos são comportamentos observáveis, não tarefas de implementação; backlog e cortes verticais devem derivar desses comportamentos (páginas 2, 4 e 5).
- **Engineering Shared Understanding:** descoberta é diferente de especificação; histórias de usuário iniciam conversas e critérios de aceitação eliminam ambiguidades (páginas 3, 5 e 6).
- **Secure Systems Architecture:** autenticação e autorização são preocupações diferentes; permissões devem ser verificadas no backend (página 5). Essa distinção fundamenta a necessidade de esclarecer quem é autorizado a agendar, sem antecipar a implementação.

- **Engineering Shared Understanding:** modelagem do domínio e linguagem ubíqua (páginas 7 e 8); critérios de aceitação verificáveis (página 6). Nesta decisão, “cadastro de cliente” e “conta de acesso” são conceitos diferentes.
- **Secure Systems Architecture:** autenticação, autorização e verificação de propriedade do recurso (páginas 4 e 5). A validação do telefone antes da associação foi proposta pela IA e **confirmada na RD-004**.
- **Architectural Feedback:** testes orientados a comportamento e proteção contra regressões (página 4). Os cenários de associação de histórico devem se tornar testes quando o fluxo for especificado.

- **Secure Systems Architecture**, páginas 4 e 5: verificações de autorização e propriedade do recurso; associar telefone sem comprovar posse criaria risco de exposição de histórico.
- **Engineering Shared Understanding**, páginas 5, 6 e 11: transformar ambiguidades em cenários verificáveis; a IA propôs a pergunta, a equipe decidiu.
- **Architectural Feedback**, página 4: testes de comportamento, incluindo impedir consulta antes da confirmação e após código inválido.

- **Engineering Shared Understanding**, páginas 7–8 e 11–12: definir o significado de “barbearia”, “cliente”, “cadastro de cliente” e “conta de acesso” antes de modelar a solução; registrar contexto e ambiguidades para a IA.
- **Aula 6 — The Architecture of Change**, páginas 4 e 10: as fronteiras de domínio e a propriedade dos dados devem ser explícitas; os detalhes de implementação ainda não estão escolhidos.
- **Secure Systems Architecture**, páginas 4–5: controle de acesso e verificação de propriedade dos recursos no backend, protegendo informações entre estabelecimentos.
- **Aula 1 — Software as a Product**, páginas 9 e 12: manter a decisão de produto incremental e não antecipar complexidade arquitetural sem necessidade demonstrada.

- **RD-006 — Engineering Shared Understanding**, páginas 7–8 e 12: conta de acesso global e cadastro operacional por estabelecimento são conceitos distintos da linguagem do domínio; a IA deve preservar essa distinção ao gerar código.
- **RD-006 — Secure Systems Architecture**, páginas 4–5: autenticação global não substitui autorização por recurso e estabelecimento; validação deve ocorrer no backend.
- **RD-006 — Aula 6 — The Architecture of Change**, páginas 4 e 10: definir fronteiras de responsabilidade e de dados antes da organização tecnológica.
- **RD-006 — Architectural Feedback**, página 4: testes orientados a comportamento verificam reutilização da conta e isolamento dos dados sem testar detalhes da implementação.

## RD-007 — Planos da barbearia, assinatura e split

- **Status:** confirmado por Lucas em 28/11/2026.
- **Decisão humana:** a barbearia configura os valores dos planos; o cliente assina e é cobrado automaticamente todo mês no cartão de crédito; o Shaverly retém uma taxa sobre o valor. Deve ser possível trocar de gateway de pagamento.
- **RF-015:** permitir que a barbearia crie planos mensais com preço próprio.
- **RF-016:** permitir que o cliente assine um plano, cadastrando o cartão na página do gateway.
- **RF-017:** dividir cada cobrança entre a barbearia e o Shaverly.
- **RF-018:** atualizar a situação da assinatura a partir dos eventos do gateway.
- **Não definido:** benefícios do plano, percentual da taxa, carência, efeitos do atraso, cancelamento e reembolso. Definir antes do código.

## RD-008 — Escopo do MVP para 07/12/2026

- **Status:** confirmado por Lucas em 28/11/2026.
- **Essencial:** autoagendamento e agendamento pela barbearia; disponibilidade e conflito; cancelamento, conclusão e histórico; isolamento entre barbearias; login; planos, assinatura e split (RD-007).
- *(Alterado pela RD-017.)* **Extra:** verificação de telefone com envio simulado (RD-004). Enquanto não existir, o histórico anterior não é vinculado nem exibido à conta (RF-010).
- **Fora:** WhatsApp e SMS reais, filiais, visão consolidada do histórico (Q-007), cartão de débito.
- **Dados de apoio:** barbearias, profissionais e serviços vêm de dados iniciais, sem telas de cadastro.
