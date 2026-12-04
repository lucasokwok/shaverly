# Shaverly — Visão geral da arquitetura conceitual

> Documento vivo. Descreve o **domínio e as fronteiras** do sistema, não a tecnologia.
> Stack, estilo arquitetural, hospedagem e pagamentos estão propostos nos [ADRs](../adr/).
> Atualizado em 01/12/2026.

## Como ler este documento

Cada item indica sua origem:

- **[Decisão]**: confirmado pela equipe em `docs/requirements.md` (cita a RD correspondente).
- **[Derivado]**: consequência direta de uma decisão, sem escolha nova.
- **[Proposta]**: sugestão a ser revisada pelos dois desenvolvedores. Não é decisão.
- **[Em aberto]**: ainda não definido. Não inventar na implementação.

## 1. Contexto e objetivo

Plataforma para **várias barbearias independentes** gerenciarem agendamentos, clientes e profissionais **[Decisão: RD-005]**. Clientes usam uma **única conta** para agendar em qualquer barbearia **[Decisão: RD-006]**.

Planos, assinaturas e split entram no MVP **[Decisão: RD-007]**. Lembretes por WhatsApp continuam fora.

## 2. Conceitos do domínio

A linguagem segue o `CONTEXT.md`. Conceitos distintos não devem ser confundidos nos nomes de código.

| Conceito | Significado | Origem |
|---|---|---|
| **Barbearia** | Estabelecimento independente, dono dos seus dados de gestão | RD-005 |
| **Conta de Acesso** | Identidade global e autenticável do cliente | RD-006 |
| **Cadastro de Cliente** | Registro operacional **local a uma barbearia**; pode existir sem conta | RD-003 |
| **Agendamento** | Marcação criada pelo cliente (com conta) ou por usuário autorizado da barbearia | RD-001, RD-002 |
| **Atendimento realizado** | Serviço efetivamente prestado; compõe o histórico | RD-003 (RF-007) |
| **Verificação de telefone** | Comprovação de posse do número por código (SMS ou WhatsApp); versão futura | RD-004, RD-017 |

> **[Proposta]** Separar **Agendamento** (intenção futura) de **Atendimento realizado** (fato ocorrido). A RD-003 diz que o histórico é composto por "serviços efetivamente realizados", o que sugere dois conceitos distintos. Validar com a equipe.

## 3. Modelo conceitual

Diagrama **conceitual**, não um esquema de banco. Os campos são os mínimos confirmados.

```mermaid
erDiagram
    BARBEARIA ||--o{ PROFISSIONAL : possui
    BARBEARIA ||--o{ SERVICO : oferece
    BARBEARIA ||--o{ CADASTRO_CLIENTE : mantem
    BARBEARIA ||--o{ AGENDAMENTO : recebe
    CONTA_ACESSO |o--o{ CADASTRO_CLIENTE : "ligada no primeiro autoagendamento"
    CADASTRO_CLIENTE |o--o{ AGENDAMENTO : possui
    PROFISSIONAL ||--o{ AGENDAMENTO : atende
    SERVICO ||--o{ AGENDAMENTO : "e do tipo"
    AGENDAMENTO |o--o| ATENDIMENTO_REALIZADO : "resulta em"

    CADASTRO_CLIENTE {
        string nome "obrigatorio"
        string telefone "identifica o cadastro"
    }
    CONTA_ACESSO {
        string telefone
    }
    AGENDAMENTO {
        string origem "cliente ou barbearia"
    }
```

Leitura das relações:

- Profissionais, serviços, cadastros de cliente e agendamentos pertencem **a uma única barbearia** **[Decisão: RD-005, RF-012]**.
- Uma **Conta de Acesso** pode ser vinculada a vários Cadastros de Cliente, no máximo um por barbearia **[Derivado: RD-006]**. Na primeira versão, o vínculo é pelo telefone, sem verificação, e cada telefone pertence a uma única conta **[Decisão: RD-017]**.
- Um Cadastro de Cliente **pode existir sem Conta de Acesso** **[Decisão: RD-003]**.

## 4. Fronteiras e responsabilidades

### Login e tabelas de pessoas

O login de qualquer pessoa, da equipe ou cliente, fica no serviço de login (Neon Auth, [ADR 0007](../adr/0007-neon-auth-com-repasse.md)). O banco do Shaverly não guarda senhas: guarda o que cada pessoa é no sistema.

| Onde | Responde | Guarda |
|---|---|---|
| Neon Auth | O e-mail e a senha conferem? | E-mail, senha e sessão; recusa e-mail repetido |
| `liberacoes_de_acesso` | Que login trabalha em qual barbearia? | Barbearia, perfil (dono, subconta ou barbeiro), profissional e cópia do e-mail. Uma barbearia por login |
| `contas_de_clientes` | Quais são os dados de cliente deste login? | Nome, telefone único e cópia do e-mail. Um por login, no sistema todo |
| `cadastros_de_clientes` | Quem esta barbearia atende? | Nome e telefone, com ou sem login. Um por pessoa em cada barbearia |

`conta_id` é o identificador do login no Neon Auth, sem chave estrangeira. Em `contas_de_clientes`, o `id` próprio é o que os cadastros referenciam: se o serviço de login mudar, o `conta_id` é atualizado e as ligações permanecem.

> **[Proposta]** Divisão lógica em módulos. É uma separação de responsabilidades, **não** uma decisão sobre implantação. Pode ser implementada dentro de um único sistema.

| Módulo | Responsabilidade |
|---|---|
| **Identidade e acesso** | Contas de Acesso, autenticação, verificação de telefone |
| **Gestão da barbearia** | Barbearias, profissionais, serviços, usuários internos e seus perfis |
| **Clientes** | Cadastros de Cliente locais e vínculo com Conta de Acesso |
| **Agendamento** | Criação, disponibilidade e regras de agendamentos |
| **Histórico** | Atendimentos realizados e sua consulta autorizada |

## 5. Princípios de segurança

Vêm das RD-004, RD-005 e RD-006 e das aulas de *Secure Systems Architecture*.

1. **Autorização no backend [Decisão: RD-005].** A separação entre barbearias é imposta pelo servidor, nunca só pela interface.
2. **Autenticação não é autorização [Derivado: RD-006].** Ter uma conta global não dá acesso a dados de nenhuma barbearia.
3. **Escopo por barbearia [Derivado: RD-005].** Toda consulta ou alteração de dados de gestão é limitada à barbearia do usuário autorizado. Um usuário da Barbearia A não acessa registros da Barbearia B.
4. **Telefone sem verificação [Decisão: RD-017].** Na primeira versão, a conta vê e pode cancelar os agendamentos do cadastro com o seu número. É um risco aceito. A regra de exigir código válido (RD-004) volta em uma versão futura.
5. **Falha fechada [Proposta].** Na dúvida (vínculo ambíguo ou fora do que a RD-017 permite), negar acesso.

## 6. Fluxos principais

### 6.1 Barbearia cria agendamento para cliente sem conta (RF-004, RF-005, RF-006)

1. Usuário autorizado informa o **telefone**, opcional **[Decisão: RD-009]**.
2. Com telefone, o sistema reutiliza o Cadastro de Cliente **daquela barbearia** ou cria um com o nome do responsável. O agendamento pode ser para o responsável ou para um dependente.
3. Sem telefone, informa-se apenas o nome, e nenhum cadastro é criado.
4. O Agendamento é criado com profissional e serviço vinculados entre si, em um horário livre do expediente, de hoje até 7 dias depois **[Decisão: RD-010, RD-014]**.

### 6.2 Cliente consulta e cancela (RD-017)

1. O cliente cria a conta informando um telefone que nenhuma outra conta usa.
2. Depois do login, escolhe uma barbearia na lista, ou a favorita é selecionada automaticamente.
3. Vê os próximos agendamentos e o histórico do cadastro com o seu telefone naquela barbearia, inclusive dependentes.
4. Pode cancelar, antes do início, um agendamento desse cadastro. O backend confere a propriedade e o horário.

> **[Em aberto]** Para a verificação futura: canal, provedor, expiração, limite de tentativas, reenvio e telefones reciclados ou alterados.

### 6.3 Cliente se autoagenda (RF-002, RF-013, RF-014)

1. O cliente se autentica com sua Conta de Acesso (necessária para agendar por conta própria).
2. Escolhe barbearia, serviço, profissional e horário.
3. O agendamento fica associado à barbearia escolhida, respeitando as regras daquele estabelecimento.

### 6.4 Equipe da barbearia usa o sistema (RD-018)

1. A pessoa entra com e-mail e senha no serviço de login, por um repasse no backend **[Decisão: [ADR 0007](../adr/0007-neon-auth-com-repasse.md)]**.
2. A cada pedido, o backend confere o token e consulta a **Liberação de acesso**, que define a barbearia, o perfil e, para o barbeiro, o profissional.
3. O núcleo decide se o perfil pode fazer a ação. O barbeiro vê e altera somente os próprios atendimentos.

## 7. O que este documento não decide

- Modelo físico de isolamento entre barbearias (banco único com escopo por barbearia, schemas, bancos separados).
- Provedor de SMS ou WhatsApp.
- Esquema físico de tabelas e APIs.

## 8. Questões em aberto que afetam a arquitetura

| Item | Impacto |
|---|---|
| Quem pode editar agendamentos | Regras de agendamento e permissões |
| Regras de comissão e indicadores do dashboard | Módulo de desempenho |
| Tela de expediente, bloqueios e feriados | Módulo de agendamento |
| Telefone reciclado ou alterado | Vínculo entre conta e cadastros |
| Cadastro e login do cliente (entrega futura da RD-018) | Módulo de identidade |
| Unidades e filiais de uma barbearia | Modelo da Barbearia |

## 9. Próximos passos sugeridos

1. Revisar este documento com o parceiro e ajustar as **[Proposta]**.
2. Revisar os ADRs 0001 a 0004.
3. Registrar em ADR a estratégia de isolamento entre barbearias.
4. Transformar os critérios de aceitação das RD em testes de comportamento antes da primeira fatia vertical.

## Referências

- [Requisitos e decisões de produto](../requirements.md)
- [Contexto e termos do domínio](../../CONTEXT.md)
- [Registros de uso da IA](../ai-usage.md)
