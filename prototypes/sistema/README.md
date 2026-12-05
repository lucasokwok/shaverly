# Protótipo das telas do sistema

Telas com dados fictícios, que respondem aos cliques, para definir o visual antes de aplicá-lo ao app. Decisões em [`docs/design/sistema.md`](../../docs/design/sistema.md).

## Executar

Na raiz do repositório:

```bash
python -m http.server 8000 --bind 127.0.0.1
```

Abra <http://127.0.0.1:8000/prototypes/sistema/>. A faixa escura no topo troca de tela; ela não faz parte do sistema. Para entrar, use `dono@exemplo.com`, `subconta@exemplo.com`, `barbeiro@exemplo.com` ou `cliente@exemplo.com`, com qualquer senha. Os dados ficam só na memória: recarregar a página volta ao início. As fontes vêm de `../landing-page/fonts/` e a logo de `assets/branding/`, por isso o servidor precisa servir a raiz.

Os elementos usados nas telas estão em <http://127.0.0.1:8000/prototypes/sistema/componentes.html>, só em HTML e CSS.

As telas do cliente desenhadas para o celular, também só em HTML e CSS, estão em `cliente.html`.

As telas do barbeiro no celular, só em HTML e CSS, estão em `barbeiro.html`.

O Dashboard, os Barbeiros (com o Sem preferência), os Serviços, os Planos e os Assinantes do dono no computador estão em `dono.html`.

O agendamento do balcão, com a busca do cliente, está em `balcao.html`, e a entrada do barbeiro convidado, em `barbeiro.html`.
