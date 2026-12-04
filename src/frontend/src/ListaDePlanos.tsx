import type { Plano } from "./api.js";
import { moeda } from "./textos.js";

// Os planos como o dono e o cliente os veem (RF-078, RF-079).
export function ListaDePlanos({ planos }: { planos: Plano[] }) {
  return (
    <ul>
      {planos.map((p) => (
        <li key={p.id}>
          <strong>{p.nome}</strong> · {moeda.format(p.precoCentavos / 100)} por mês
          {p.descricao && <p>{p.descricao}</p>}
          <ul>
            {p.servicos.map((s) => (
              <li key={s.servicoId}>
                {s.nome}: {s.cotaTitular} do titular, {s.cotaDependentes} dos dependentes
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
