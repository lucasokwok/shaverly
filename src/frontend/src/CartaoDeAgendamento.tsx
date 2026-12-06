import type { ReactNode } from "react";
import type { Situacao } from "./api.js";
import { valor } from "./textos.js";

export const PeloPlano = () => <span className="etiqueta">pelo plano</span>;

// O preco ou, no lugar dele, o plano em destaque. O nao pago nao tem destaque.
export const Valor = ({ de }: { de: Parameters<typeof valor>[0] }) =>
  de.peloPlano && !de.naoPago ? <PeloPlano /> : valor(de);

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
