# Demo do software

## Endereço publicado

Ainda não há.

## Roteiro (preencher quando cada fluxo funcionar)

| Fluxo | Regra demonstrada | Dados de apoio | PR |
|---|---|---|---|
| Agendar para telefone novo e depois para um dependente | Telefone identifica o cadastro; dependente fica sob o responsável (RD-009) | `npm run db:preparar` | #25 |
| Agendar sem telefone | Aviso e nenhum cadastro (RD-009) | os mesmos | #25 |
| Trocar o serviço e o dia | Só profissionais vinculados; só horários livres (RD-010, RD-014) | os mesmos | #25 |
| Disputar o mesmo horário em duas abas | A segunda é recusada e a lista se atualiza (RD-014) | os mesmos | #31 |
| Cancelar um agendamento, confirmar e desfazer | O horário volta a ser oferecido (RD-015) | os mesmos | #33 |
| Registrar falta, concluir e consultar o histórico | Ações conforme o momento; dependente no histórico do responsável (RD-015) | um agendamento já iniciado | #33 |
| Marcar o titular duas vezes no mesmo horário e confirmar para um dependente | Uma reserva por vez para o titular e até 4 por cadastro (RD-016) | os mesmos | #35 |

## Plano B

O que mostrar se a internet, a hospedagem ou um sandbox falhar.
