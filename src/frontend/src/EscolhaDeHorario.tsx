import { useEffect, useState } from "react";
import { buscarHorarios, explicar } from "./api.js";

type Consulta = { servicoId: string; profissionalId: string; data: string };

// Quem usa este componente troca a key quando a consulta muda.
export function EscolhaDeHorario({
  consulta,
  aoEscolher,
}: {
  consulta: Consulta;
  aoEscolher: (horario: string) => void;
}) {
  const [horarios, setHorarios] = useState<string[] | null>(null);
  const [falha, setFalha] = useState("");
  const [escolhido, setEscolhido] = useState("");
  const { servicoId, profissionalId, data } = consulta;

  useEffect(() => {
    let atual = true;
    aoEscolher("");
    if (servicoId && profissionalId && data) {
      buscarHorarios({ servicoId, profissionalId, data }).then(
        (livres) => atual && setHorarios(livres),
        (erro) => atual && setFalha(explicar(erro)),
      );
    }
    return () => {
      atual = false;
    };
  }, [servicoId, profissionalId, data, aoEscolher]);

  return (
    <>
      <p>
        <label htmlFor="horario">Horário</label>{" "}
        <select
          id="horario"
          required
          value={escolhido}
          onChange={(e) => {
            setEscolhido(e.target.value);
            aoEscolher(e.target.value);
          }}
        >
          <option value="">Escolha</option>
          {horarios?.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
      </p>
      {horarios?.length === 0 && <p>Nenhum horário livre neste dia.</p>}
      {falha && <p role="alert">{falha}</p>}
    </>
  );
}
