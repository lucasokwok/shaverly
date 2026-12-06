import type { ReactNode } from "react";

export const Logo = () => (
  <img className="logo" src="/logo.svg" width={2000} height={460} alt="Shaverly" />
);

// As telas de antes do login: a logo, o formulario num cartao e o slogan.
export function Entrada({ children }: { children: ReactNode }) {
  return (
    <div className="entrada">
      <Logo />
      <div className="cartao">{children}</div>
      <p className="slogan">Seu negócio no ritmo certo.</p>
    </div>
  );
}

export type Item = { nome: string; titulo?: string };

// O menu, o titulo da secao atual e o sair. Sem itens, nao ha menu.
export function Moldura({
  itens = [],
  atual,
  legenda,
  rodape = false,
  aoIr,
  movel = false,
  sair,
  children,
}: {
  itens?: Item[];
  atual: Item;
  // Acima do titulo: a barbearia.
  legenda?: string;
  // A frase no fim do menu, so para a equipe.
  rodape?: boolean;
  aoIr?: (nome: string) => void;
  // No celular, o menu vira uma barra embaixo.
  movel?: boolean;
  sair?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={`painel ${itens.length ? "" : "sem-menu"} ${movel ? "movel" : ""}`}>
      {itens.length > 0 && (
        <nav className="menu" aria-label="Seções">
          <Logo />
          {itens.map(({ nome }) => (
            <button
              key={nome}
              type="button"
              aria-current={nome === atual.nome ? "page" : undefined}
              onClick={() => aoIr?.(nome)}
            >
              {nome}
            </button>
          ))}
          {rodape && <p className="rodape">Seu dia, organizado.</p>}
        </nav>
      )}
      <div>
        <header className="cabecalho">
          {itens.length === 0 && <Logo />}
          <div>
            {legenda && <p className="legenda">{legenda}</p>}
            <h1>{atual.titulo ?? atual.nome}</h1>
          </div>
          {sair}
        </header>
        <div className="conteudo">{children}</div>
      </div>
    </div>
  );
}
