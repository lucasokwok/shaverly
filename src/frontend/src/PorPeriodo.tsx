import { CampoDeData } from "./CampoDeData.js";
import { useEffect, useId, useState, type ReactNode } from "react";
import { explicar } from "./api.js";

// Uma lista, e nao um objeto: chaves numericas passariam a frente do mes atual.
const periodos = [
  ["mes", "Mês atual"],
  ["7", "Últimos 7 dias"],
  ["15", "Últimos 15 dias"],
  ["30", "Últimos 30 dias"],
  ["entre", "Entre datas"],
];
const periodosComAno = [periodos[0]!, ["ano", "Ano"], ...periodos.slice(1)];

// "2026-12-01" como "01/12/2026".
const data = (dia: string) => dia.split("-").reverse().join("/");

// A secao que consulta o servidor pelo periodo escolhido e mostra a resposta. O `buscar`
// precisa ser sempre a mesma funcao, ou a consulta se repete.
export function PorPeriodo<T extends { de: string; ate: string }>({
  titulo,
  buscar,
  atualizacao,
  comAno = false,
  children,
}: {
  titulo: string;
  buscar: (consulta: string) => Promise<T>;
  atualizacao: number;
  comAno?: boolean;
  children: (dados: T) => ReactNode;
}) {
  const id = useId();
  const [periodo, setPeriodo] = useState("mes");
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");
  // Vazio e o ano atual, que o servidor conhece no fuso da barbearia.
  const [ano, setAno] = useState("");
  const [resposta, setResposta] = useState<{ consulta: string; dados: T } | null>(null);
  const [falha, setFalha] = useState("");
  const consulta = montarConsulta({ periodo, de, ate, ano });

  useEffect(() => {
    let atual = true;
    setFalha("");
    if (consulta) {
      buscar(consulta).then(
        (dados) => atual && setResposta({ consulta, dados }),
        (erro) => atual && setFalha(explicar(erro)),
      );
    }
    return () => {
      atual = false;
    };
  }, [buscar, consulta, atualizacao]);

  // Os numeros de outro periodo nao aparecem enquanto os novos carregam.
  const dados = !falha && resposta?.consulta === consulta ? resposta.dados : null;
  const campo = (tipo: string, rotulo: string, valor: string, mudar: (novo: string) => void) => (
    <p>
      <label htmlFor={id + rotulo}>{rotulo}</label>{" "}
      {tipo === "date" ? (
        <CampoDeData id={id + rotulo} valor={valor} aoMudar={mudar} />
      ) : (
        <input
          id={id + rotulo}
          type={tipo}
          value={valor}
          placeholder={tipo === "number" ? dados?.de.slice(0, 4) : undefined}
          onChange={(e) => mudar(e.target.value)}
        />
      )}
    </p>
  );

  return (
    <section aria-label={titulo}>
      <div className="barra consulta">
        <p>
          <label htmlFor={id}>Período</label>{" "}
          <select id={id} value={periodo} onChange={(e) => setPeriodo(e.target.value)}>
            {(comAno ? periodosComAno : periodos).map(([valor, rotulo]) => (
              <option key={valor} value={valor}>
                {rotulo}
              </option>
            ))}
          </select>
        </p>
        {periodo === "ano" && campo("number", "Ano", ano, setAno)}
        {periodo === "entre" && (
          <>
            {campo("date", "De", de, setDe)}
            {campo("date", "Até", ate, setAte)}
          </>
        )}
      </div>
      {falha && <p role="alert">{falha}</p>}
      {dados && (
        <>
          <p className="nota">{`De ${data(dados.de)} a ${data(dados.ate)}`}</p>
          {children(dados)}
        </>
      )}
    </section>
  );
}

// Vazia enquanto falta uma data ou o ano esta pela metade.
function montarConsulta(escolha: { periodo: string; de: string; ate: string; ano: string }) {
  const { periodo, de, ate, ano } = escolha;
  if (periodo === "entre") return de && ate ? `periodo=entre&de=${de}&ate=${ate}` : "";
  if (periodo === "ano" && ano) return /^\d{4}$/.test(ano) ? `periodo=ano&ano=${ano}` : "";
  return `periodo=${periodo}`;
}
