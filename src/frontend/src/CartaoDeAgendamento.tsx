import type { ReactNode } from "react";
import type { Situacao } from "./api.js";

// Um agendamento na lista, com a faixa e o selo na cor da situacao (decisoes 10 e 11 de
// docs/design/sistema.md). O selo sempre traz o texto.
export function CartaoDeAgendamento({
  quando,
  titulo,
  detalhe,
  situacao = "agendado",
  selo,
  children,
}: {
  quando: string;
  titulo: ReactNode;
  detalhe: ReactNode;
  situacao?: Situacao;
  selo?: string;
  // Avisos e acoes, abaixo dos dados.
  children?: ReactNode;
}) {
  return (
    <li className={`agendamento ${situacao}`}>
      <span className="hora">{quando}</span>{" "}
      <div>
        <strong>{titulo}</strong> <span className="detalhe">{detalhe}</span>
      </div>{" "}
      {selo && <span className={`selo ${situacao}`}>{selo}</span>} {children}
    </li>
  );
}
