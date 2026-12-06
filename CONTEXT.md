# Contexto do Shaverly

O Shaverly é uma plataforma de gestão de agendamentos, clientes e profissionais para múltiplas barbearias independentes. Stack e arquitetura estão nos [ADRs](docs/adr/).

## Termos confirmados

- **Plano:** oferta mensal criada por uma barbearia, com preço próprio e serviços inclusos, que o cliente pode assinar.
- **Assinatura:** vínculo do cliente com um plano, cobrado automaticamente todo mês no cartão de crédito.
- **Gateway de pagamento:** provedor externo que guarda o cartão, cobra e divide o valor.
- **Ciclo:** período de uma assinatura entre um pagamento confirmado e a próxima cobrança (RD-023).
- **Cota:** quantas vezes por ciclo um serviço do plano pode ser usado, pelo titular ou pelos dependentes.
- **Pelo plano:** agendamento que consome uma cota da assinatura. O que não consome é **avulso**.
- **Split:** divisão de cada cobrança entre a barbearia e o Shaverly.

- **Cliente:** pessoa para quem são registrados agendamentos e atendimentos. No autoagendamento, o telefone é obrigatório; no agendamento pela barbearia é opcional, e o nome basta não estar vazio (RD-009).
- **Ficha de cliente:** registro operacional mantido pela barbearia, com chave própria, ao qual se associa o histórico de serviços efetivamente realizados. O telefone, único na barbearia, encontra a ficha no balcão. Pode existir sem conta de cliente. Antes chamada de cadastro de cliente, termo que ainda aparece nos requisitos, em nomes de funções e na tela.
- **Responsável:** dono do telefone de uma ficha de cliente. Na tela e nas regras de reserva, é o **titular**.
- **Reservas simultâneas:** agendamentos de um mesmo cadastro que se sobrepõem. O titular tem no máximo uma por vez, e o cadastro, no máximo quatro (RD-016).
- **Dependente:** pessoa atendida sob o cadastro de um responsável. Não tem cadastro próprio.
- **Profissional:** barbeiro de uma barbearia, vinculado aos serviços que pode prestar.
- **Serviço:** o que a barbearia oferece, com duração estimada e preço.
- **Expediente:** jornada semanal de um profissional, formada por períodos.
- **Período:** intervalo contínuo de trabalho em um dia da semana.
- **Horário livre:** início em que o atendimento cabe em um período e não conflita com outro agendamento do profissional.
- **Agendado:** situação inicial do agendamento.
- **Concluído:** atendimento realizado. É presumido quando o horário termina sem cancelamento nem falta.
- **Falta:** o cliente não apareceu.
- **Cancelado:** agendamento desfeito por outro motivo.
- **Histórico:** agendamentos concluídos, faltas e cancelados de uma ficha de cliente. Só os concluídos são serviços realizados.
- **Destaque:** profissional escolhido pelo dono, até ser trocado, que pode ter prioridade no agendamento sem preferência.
- **Conta de cliente:** conta única Shaverly do cliente, reutilizável para se autenticar e agendar em diferentes barbearias. É exigida para o autoagendamento e tem nome, e-mail (o login) e telefone, os dois últimos únicos (RD-019).
- **Ligação:** associação entre a conta de cliente e a ficha de cliente de uma barbearia, pela chave. Feita no primeiro autoagendamento naquela barbearia, somente pelo telefone (RD-022).
- **Barbearia:** estabelecimento independente, com seus próprios profissionais, serviços, agendamentos e registros de clientes. A conta global do cliente não elimina essa separação.
- **Equipe da barbearia:** contas de dono, subconta e barbeiro, cada uma de uma única barbearia (RD-018).
- **Dono:** conta com acesso a tudo da própria barbearia. Pode ser também barbeiro.
- **Subconta:** conta que fica conectada na barbearia para agendar, alterar situações e consultar agenda e histórico, sem configurações.
- **Conta do balcão:** a subconta da barbearia, gerada pelo dono, com e-mail `balcao.<nome da barbearia>@shaverly.com.br` e uma senha mostrada uma única vez (RD-027).
- **Barbeiro:** conta ligada a um profissional, que vê e atualiza os próprios atendimentos.
- **Convite de barbeiro:** e-mail que o dono registra para um profissional. A conta criada com ele, por "Sou barbeiro convidado", vira a conta de barbeiro (RD-026).
- **Acesso da equipe:** registro que permite a uma conta da equipe usar uma barbearia com um perfil. Liberar é criar esse registro, e retirar a liberação é apagá-lo.
- **Barbearia favorita:** a única barbearia que a conta escolhe para abrir automaticamente no login (RD-017).
- **Agendamento:** marcação de um serviço com um profissional, criada pelo próprio cliente ou por um usuário autorizado da barbearia. A barbearia pode informar o telefone, mantendo um cadastro reutilizável sem exigir conta de acesso, ou apenas o nome (RD-009).

Na primeira versão não há verificação de telefone: a conta vê o cadastro com o seu número, e cada telefone pertence a uma única conta. A comprovação da posse (RD-004) fica para uma versão futura, e o risco aceito está na RD-017.

## Referências e limites

Os [requisitos](docs/requirements.md) preservam as decisões confirmadas RD-001 a RD-018, propostas da IA e critérios preliminares com seus respectivos estados de validação. Os registros devem ser lidos em sequência: decisões posteriores esclarecem pendências dos registros anteriores.

O cliente vê seus agendamentos e históricos separados por barbearia (RD-017). Assinaturas de planos entram no MVP (RD-007). Lembretes por WhatsApp continuam fora.

As contribuições da IA, decisões humanas e relações com as aulas estão em [docs/ai/](docs/ai/README.md).
