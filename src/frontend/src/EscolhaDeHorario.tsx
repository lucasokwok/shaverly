import { useEffect, useState } from "react";
import { buscarHorarios, explicar, mensagens } from "./api.js";
import { CampoDeData } from "./CampoDeData.js";

type Consulta = { servicoId: string; profissionalId: string; data: string };

// O dia e digitado em dd/mm/aaaa; um dia fora de hoje ate o limite e explicado (decisao 26).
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
        <CampoDeData id="dia" valor={escolhido} aoMudar={aoEscolher} />
      </p>
      {escolhido && !dias.includes(escolhido) && (
        <p role="alert">{mensagens["inicio-alem-do-limite"]}</p>
      )}
    </>
  );
}

const diaDaSemana = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "short" });

// "ter 08/12"; o primeiro dia da lista e hoje.
const rotuloDoDia = (dia: string, hoje: boolean) => {
  const [, mes, numero] = dia.split("-");
  const semana = diaDaSemana.format(new Date(`${dia}T00:00:00Z`)).replace(".", "");
  return `${hoje ? "Hoje" : semana} ${numero}/${mes}`;
};

// O cliente escolhe o dia num botao: hoje e os dias seguintes que o servidor libera (RD-028).
// Um dia sem horarios continua escolhivel e mostra "Nenhum horario livre neste dia".
export function BotoesDeDia({
  dias,
  escolhido,
  aoEscolher,
}: {
  dias: string[];
  escolhido: string;
  aoEscolher: (dia: string) => void;
}) {
  return (
    <fieldset className="escolhas">
      <legend>Dia</legend>
      <div className="opcoes dias">
        {dias.map((dia, i) => (
          <label key={dia} className="opcao">
            <input
              type="radio"
              name="dia"
              required
              value={dia}
              checked={escolhido === dia}
              onChange={() => aoEscolher(dia)}
            />
            {rotuloDoDia(dia, i === 0)}
          </label>
        ))}
      </div>
    </fieldset>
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
