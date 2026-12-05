import { useEffect, useState } from "react";
import { buscarDesempenho, explicar, type Desempenho } from "./api.js";
import { moeda } from "./textos.js";

// Uma lista, e nao um objeto: chaves numericas passariam a frente do mes atual.
const periodos = [
  ["mes", "Mês atual"],
  ["7", "Últimos 7 dias"],
  ["15", "Últimos 15 dias"],
  ["30", "Últimos 30 dias"],
  ["entre", "Entre datas"],
];

// "2026-12-01" como "01/12/2026".
const data = (dia: string) => dia.split("-").reverse().join("/");

// Atendimentos e comissoes por profissional num periodo (RD-024). O servidor limita o
// barbeiro aos proprios numeros.
export function Dashboard({ atualizacao = 0 }: { atualizacao?: number }) {
  const [periodo, setPeriodo] = useState("mes");
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");
  const [resposta, setResposta] = useState<{ consulta: string; dados: Desempenho } | null>(null);
  const [falha, setFalha] = useState("");
  const consulta =
    periodo !== "entre"
      ? `periodo=${periodo}`
      : de && ate
        ? `periodo=entre&de=${de}&ate=${ate}`
        : "";

  useEffect(() => {
    let atual = true;
    setFalha("");
    if (consulta) {
      buscarDesempenho(consulta).then(
        (dados) => atual && setResposta({ consulta, dados }),
        (erro) => atual && setFalha(explicar(erro)),
      );
    }
    return () => {
      atual = false;
    };
  }, [consulta, atualizacao]);

  // Os numeros de outro periodo nao aparecem enquanto os novos carregam.
  const dados = !falha && resposta?.consulta === consulta ? resposta.dados : null;
  const dia = (id: string, rotulo: string, valor: string, mudar: (novo: string) => void) => (
    <>
      {" "}
      <label htmlFor={id}>{rotulo}</label>{" "}
      <input id={id} type="date" value={valor} onChange={(e) => mudar(e.target.value)} />
    </>
  );

  return (
    <section>
      <h2>Dashboard</h2>
      <p>
        <label htmlFor="periodo">Período</label>{" "}
        <select id="periodo" value={periodo} onChange={(e) => setPeriodo(e.target.value)}>
          {periodos.map(([valor, rotulo]) => (
            <option key={valor} value={valor}>
              {rotulo}
            </option>
          ))}
        </select>
        {periodo === "entre" && (
          <>
            {dia("periodo-de", "De", de, setDe)}
            {dia("periodo-ate", "Até", ate, setAte)}
          </>
        )}
      </p>
      {falha && <p role="alert">{falha}</p>}
      {dados && (
        <>
          <p>{`De ${data(dados.de)} a ${data(dados.ate)}`}</p>
          {dados.linhas.length === 0 ? (
            <p>Nenhum atendimento concluído no período.</p>
          ) : (
            <Tabela {...dados} />
          )}
        </>
      )}
    </section>
  );
}

function Tabela({ linhas, total }: Desempenho) {
  const reais = (centavos: number) => moeda.format(centavos / 100);
  const linha = (nome: string, s: Desempenho["total"]) => (
    <tr key={nome}>
      <th scope="row">{nome}</th>
      <td>{s.atendimentos}</td>
      <td>{reais(s.valorCentavos)}</td>
      <td>{reais(s.comissaoAvulsoCentavos)}</td>
      <td>{reais(s.comissaoPlanoCentavos)}</td>
      <td>{reais(s.comissaoCentavos)}</td>
    </tr>
  );
  return (
    <table>
      <thead>
        <tr>
          <th scope="col">Profissional</th>
          <th scope="col">Atendimentos</th>
          <th scope="col">Valor dos serviços</th>
          <th scope="col">Comissão dos avulsos</th>
          <th scope="col">Comissão pelo plano</th>
          <th scope="col">Comissão total</th>
        </tr>
      </thead>
      <tbody>{linhas.map((l) => linha(l.profissional, l))}</tbody>
      <tfoot>{linha("Total", total)}</tfoot>
    </table>
  );
}
