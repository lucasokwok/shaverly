# Cadastro de barbeiros e escala

- **Data:** 05/12/2026
- **Integrante:** Lucas
- **Agente:** Claude Code
- **Issue / PR:** [#174](https://github.com/lucasokwok/shaverly/issues/174), PRs [#175](https://github.com/lucasokwok/shaverly/pull/175) (regra), [#176](https://github.com/lucasokwok/shaverly/pull/176) (API) e [#177](https://github.com/lucasokwok/shaverly/pull/177) (tela)

## Pedido

O dono cadastrar barbeiros e escolher a escala de cada um.

## O que a IA propôs

Uma seção com um quadro por barbeiro e outro para o novo, escala semanal com até dois turnos, nome sem repetir garantido por uma trava na barbearia, sem restrição nova no banco.

## O que a equipe decidiu ou rejeitou

Lucas pediu a escala editável por barbeiro e aceitou as regras do nome, dos turnos e da correção do nome.

## Erros ou limites da IA

Duas seções receberam a mesma chave do React, e cadastrar um barbeiro as duplicava; os testes passaram, e o defeito só apareceu no navegador. Foi corrigido, com um teste. Uma restrição de nome único no banco foi descartada porque os bancos locais já têm nomes repetidos criados pelos testes.

## Como foi verificado

Antes da implementação, falharam 6 testes de integração e os arquivos de teste da regra e da tela; o teste das seções duplicadas falhou antes da correção. `npm run check` passou com o banco local, com 523 testes no backend. Com o Playwright, em banco e login locais: o nome repetido foi recusado, o barbeiro novo ganhou escala só na segunda das 10h às 11h e um serviço, e o agendamento ofereceu 10:00 e 10:15, sem erro no console.

## Aula relacionada

Testes: usar a tela de ponta a ponta achou o que os testes por componente não viam.
