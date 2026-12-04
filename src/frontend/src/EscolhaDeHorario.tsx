import { useEffect, useState } from "react";
import { buscarHorarios, explicar } from "./api.js";

type Consulta = { servicoId: string; profissionalId: string; data: string };

// Quem usa este componente troca a key quando a consulta muda.
export function EscolhaDeHorario({
  consulta,
  escolhido,
  aoEscolher,
  buscar = buscarHorarios,
}: {
  consulta: Consulta;
  escolhido: string;
  aoEscolher: (horario: string) => void;
  // O balcao consulta a propria barbearia; o cliente, a que escolheu. Deve ser estavel.
  buscar?: (consulta: Consulta) => Promise<string[]>;
}) {
  const [horarios, setHorarios] = useState<string[] | null>(null);
  const [falha, setFalha] = useState("");
  const { servicoId, profissionalId, data } = consulta;

  useEffect(() => {
    let atual = true;
    aoEscolher("");
    if (servicoId && profissionalId && data) {
      buscar({ servicoId, profissionalId, data }).then(
        (livres) => atual && setHorarios(livres),
        (erro) => atual && setFalha(explicar(erro)),
      );
    }
    return () => {
      atual = false;
    };
  }, [servicoId, profissionalId, data, aoEscolher, buscar]);

  return (
    <>
      <p>
        <label htmlFor="horario">Horário</label>{" "}
        <select
          id="horario"
          required
          value={escolhido}
          onChange={(e) => aoEscolher(e.target.value)}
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
