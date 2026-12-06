import { useEffect, useState } from "react";
import { buscarHorarios, explicar, mensagens } from "./api.js";

type Consulta = { servicoId: string; profissionalId: string; data: string };

// O calendario vai de hoje ate o limite; um dia digitado fora dele e explicado (decisao 26).
export function EscolhaDoDia({
  dias,
  escolhido,
  aoEscolher,
}: {
  dias: string[];
  escolhido: string;
  aoEscolher: (dia: string) => void;
}) {
  return (
    <>
      <p>
        <label htmlFor="dia">Dia</label>{" "}
        <input
          id="dia"
          type="date"
          required
          min={dias[0]}
          max={dias.at(-1)}
          value={escolhido}
          onChange={(e) => aoEscolher(e.target.value)}
        />
      </p>
      {escolhido && !dias.includes(escolhido) && (
        <p role="alert">{mensagens["inicio-alem-do-limite"]}</p>
      )}
    </>
  );
}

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
      {horarios && (
        <fieldset className="escolhas">
          <legend>Horário</legend>
          {horarios.length === 0 && <p className="nota">Nenhum horário livre neste dia.</p>}
          <div className="opcoes horarios">
            {horarios.map((h) => (
              <label key={h} className="opcao">
                <input
                  type="radio"
                  name="horario"
                  required
                  value={h}
                  checked={escolhido === h}
                  onChange={() => aoEscolher(h)}
                />
                {h}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {falha && <p role="alert">{falha}</p>}
    </>
  );
}
