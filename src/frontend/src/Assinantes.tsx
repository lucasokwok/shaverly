import { useEffect, useState } from "react";
import { buscarAssinantes, explicar, type Assinante } from "./api.js";
import { moeda, situacoesDaAssinatura } from "./textos.js";

const porNome = (a: Assinante, b: Assinante) => a.nome.localeCompare(b.nome, "pt-BR");
const urgencia = { "em-atraso": 0, ativa: 1, cancelada: 2, pendente: 3 };

// As ordens que o dono escolhe; os empates seguem o nome (RF-088).
const ordens = {
  nome: { rotulo: "Nome", comparar: porNome },
  // A data que aparece na linha: quem ja venceu fica no topo.
  vencimento: {
    rotulo: "Vencimento mais próximo",
    comparar: (a: Assinante, b: Assinante) => Date.parse(a.cicloFim) - Date.parse(b.cicloFim),
  },
  situacao: {
    rotulo: "Situação",
    comparar: (a: Assinante, b: Assinante) => urgencia[a.situacao] - urgencia[b.situacao],
  },
  plano: {
    rotulo: "Plano",
    comparar: (a: Assinante, b: Assinante) => a.precoCentavos - b.precoCentavos,
  },
};
type Ordem = keyof typeof ordens;

// Quem assina os planos da barbearia, somente para consulta (RF-088).
export function Assinantes() {
  const [assinantes, setAssinantes] = useState<Assinante[] | null>(null);
  const [falha, setFalha] = useState("");
  const [ordem, setOrdem] = useState<Ordem>("nome");

  useEffect(() => {
    buscarAssinantes().then(setAssinantes, (erro) => setFalha(explicar(erro)));
  }, []);

  const { comparar } = ordens[ordem];
  const ordenados = [...(assinantes ?? [])].sort((a, b) => comparar(a, b) || porNome(a, b));

  return (
    <section>
      <h2>Assinantes</h2>
      {falha && <p role="alert">{falha}</p>}
      {assinantes?.length === 0 && <p>Nenhum assinante.</p>}
      {ordenados.length > 0 && (
        <p>
          <label htmlFor="ordem-dos-assinantes">Ordenar por</label>{" "}
          <select
            id="ordem-dos-assinantes"
            value={ordem}
            onChange={(e) => setOrdem(e.target.value as Ordem)}
          >
            {Object.entries(ordens).map(([valor, { rotulo }]) => (
              <option key={valor} value={valor}>
                {rotulo}
              </option>
            ))}
          </select>
        </p>
      )}
      <ul>
        {ordenados.map((a) => (
          <li key={a.id}>
            <strong>{a.nome}</strong> · {a.telefone} · {a.plano} ·{" "}
            {moeda.format(a.precoCentavos / 100)} por mês · {situacoesDaAssinatura[a.situacao]} ·{" "}
            {a.situacao === "cancelada" ? "saldo" : "ciclo"} até{" "}
            {new Date(a.cicloFim).toLocaleDateString("pt-BR")}
          </li>
        ))}
      </ul>
    </section>
  );
}
