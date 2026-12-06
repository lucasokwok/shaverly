import type { ReactNode } from "react";
import type { Plano } from "./api.js";
import { moeda } from "./textos.js";

// Os planos como o dono e o cliente os veem (RF-078, RF-079).
export function ListaDePlanos({
  planos,
  acao,
}: {
  planos: Plano[];
  // O que se pode fazer com cada plano, quando houver.
  acao?: (plano: Plano) => ReactNode;
}) {
  return (
    <ul className="lista planos" aria-label="Planos da barbearia">
      {planos.map((p) => (
        <li key={p.id} className="plano">
          <div className="topo">
            <strong>{p.nome}</strong> <span>{moeda.format(p.precoCentavos / 100)} por mês</span>
          </div>{" "}
          {p.desativado && (
            <p>
              <span className="selo cancelada">Desativado</span>
            </p>
          )}
          {p.descricao && <p>{p.descricao}</p>}
          <ul>
            {p.servicos.map((s) => (
              <li key={s.servicoId}>
                {s.nome}: {s.cotaTitular} do titular, {s.cotaDependentes} dos dependentes
              </li>
            ))}
          </ul>
          {acao && <div className="acoes">{acao(p)}</div>}
        </li>
      ))}
    </ul>
  );
}
