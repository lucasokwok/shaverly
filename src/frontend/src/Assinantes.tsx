import { useEffect, useState } from "react";
import { buscarAssinantes, explicar, type Assinante } from "./api.js";
import { Rolagem } from "./Rolagem.js";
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
      {assinantes?.length === 0 && <p className="estado">Nenhum assinante.</p>}
      {ordenados.length > 0 && (
        <>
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
          <Rolagem rotulo="Assinantes">
            <table className="textos">
              <thead>
                <tr>
                  <th scope="col">Nome</th>
                  <th scope="col">Telefone</th>
                  <th scope="col">Plano</th>
                  <th scope="col">Preço por mês</th>
                  <th scope="col">Situação</th>
                  <th scope="col">Ciclo ou saldo até</th>
                </tr>
              </thead>
              <tbody>
                {ordenados.map((a) => (
                  <tr key={a.id}>
                    <th scope="row">{a.nome}</th>
                    <td>{a.telefone}</td>
                    <td>{a.plano}</td>
                    <td>{moeda.format(a.precoCentavos / 100)}</td>
                    <td>
                      <span className={`selo ${a.situacao}`}>
                        {situacoesDaAssinatura[a.situacao]}
                      </span>
                    </td>
                    <td>
                      {a.situacao === "cancelada" ? "saldo" : "ciclo"} até{" "}
                      {new Date(a.cicloFim).toLocaleDateString("pt-BR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Rolagem>
        </>
      )}
    </section>
  );
}
