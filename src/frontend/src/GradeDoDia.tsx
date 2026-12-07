import type { AgendaDeUmDia } from "./api.js";
import { atendido, hora } from "./textos.js";

type Agendamento = AgendaDeUmDia["agendamentos"][number];

const MEIA_HORA = 30;
// Altura de cada meia hora, em rem; o agendamento ocupa a duracao dele nessa escala.
const LINHA = 3;

const minutosDoDia = (instante: string, fuso: string) => {
  const [h, m] = hora(instante, fuso).split(":").map(Number) as [number, number];
  return h * 60 + m;
};
const duracao = (a: Agendamento) => (Date.parse(a.fim) - Date.parse(a.inicio)) / 60_000;
const texto = (minutos: number) =>
  `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;

// O dia como numa agenda de papel (RD-028): uma coluna por barbeiro, linhas de 30 minutos e cada
// agendamento com a altura da sua duracao. Acionar um agendamento o seleciona; o cartao dele,
// com as mudancas de situacao, fica fora da grade.
export function GradeDoDia({
  agendamentos,
  colunas,
  selecionado,
  aoSelecionar,
}: {
  agendamentos: Agendamento[];
  colunas: string[];
  selecionado: string;
  aoSelecionar: (id: string) => void;
}) {
  if (agendamentos.length === 0) return null;

  const inicios = agendamentos.map((a) => minutosDoDia(a.inicio, a.fuso));
  const fins = agendamentos.map((a, i) => inicios[i]! + duracao(a));
  const abre = Math.floor(Math.min(...inicios) / MEIA_HORA) * MEIA_HORA;
  const fecha = Math.ceil(Math.max(...fins) / MEIA_HORA) * MEIA_HORA;
  const linhas = Array.from({ length: (fecha - abre) / MEIA_HORA }, (_, i) => abre + i * MEIA_HORA);
  // Barbeiros sem atendimento no dia tambem ganham coluna; quem nao esta na lista entra pelo nome.
  const nomes = [...new Set([...colunas, ...agendamentos.map((a) => a.profissional)])]
    .filter((nome) => colunas.length === 0 || colunas.includes(nome))
    .sort((a, b) => a.localeCompare(b, "pt-BR"));

  return (
    <div
      role="group"
      aria-label="Grade da agenda"
      className="grade"
      style={{ gridTemplateColumns: `3.5rem repeat(${nomes.length}, minmax(9rem, 1fr))` }}
    >
      <span />
      {nomes.map((nome) => (
        <span key={nome} role="columnheader" className="grade-cabeca">
          {nome}
        </span>
      ))}
      <div className="grade-horas">
        {linhas.map((minutos) => (
          <span key={minutos} role="rowheader" style={{ height: `${LINHA}rem` }}>
            {texto(minutos)}
          </span>
        ))}
      </div>
      {nomes.map((nome) => (
        <div
          key={nome}
          data-barbeiro={nome}
          className="grade-coluna"
          style={{ height: `${linhas.length * LINHA}rem` }}
        >
          {agendamentos.map((a, i) =>
            a.profissional !== nome ? null : (
              <button
                key={a.id}
                type="button"
                className={`grade-bloco ${a.situacao}`}
                aria-pressed={selecionado === a.id}
                style={{
                  top: `${((inicios[i]! - abre) / MEIA_HORA) * LINHA}rem`,
                  height: `${(duracao(a) / MEIA_HORA) * LINHA}rem`,
                }}
                onClick={() => aoSelecionar(selecionado === a.id ? "" : a.id)}
              >
                <strong>{hora(a.inicio, a.fuso)}</strong> {atendido(a)}
                <span className="grade-servico">{a.servico}</span>
              </button>
            ),
          )}
        </div>
      ))}
    </div>
  );
}
