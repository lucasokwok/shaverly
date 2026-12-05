# Protótipo das telas do sistema

Telas estáticas com dados fictícios, para definir o visual antes de aplicá-lo ao app. Decisões em [`docs/design/sistema.md`](../../docs/design/sistema.md).

## Executar

Na raiz do repositório:

```bash
python -m http.server 8000 --bind 127.0.0.1
```

Abra <http://127.0.0.1:8000/prototypes/sistema/>. A faixa escura no topo troca de tela; ela não faz parte do sistema. As fontes vêm de `../landing-page/fonts/` e a logo de `assets/branding/`, por isso o servidor precisa servir a raiz.
