import type { Situacao } from "./api.js";
import { atendido, hora } from "./textos.js";

// O que a grade precisa de um agendamento; a agenda do dia e a da semana servem.
export type Bloco = {
  id: string;
  inicio: string;
  fim: string;
  fuso: string;
  servico: string;
  atendido: string;
  responsavel: string | null;
  situacao?: Situacao;
};
export type Coluna = { chave: string; rotulo: string };

const MEIA_HORA = 30;
// Altura de cada meia hora, em rem; o agendamento ocupa a duracao dele nessa escala.
const LINHA = 3;

const minutosDoDia = (instante: string, fuso: string) => {
  const [h, m] = hora(instante, fuso).split(":").map(Number) as [number, number];
  return h * 60 + m;
};
const duracao = (a: Bloco) => (Date.parse(a.fim) - Date.parse(a.inicio)) / 60_000;
const texto = (minutos: number) =>
  `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;

// Os agendamentos como numa agenda de papel (RD-028): uma coluna por barbeiro ou por dia, linhas
// de 30 minutos e cada agendamento com a altura da sua duracao. Acionar um agendamento o
// seleciona; o cartao dele fica fora da grade.
export function GradeDeHorarios<T extends Bloco>({
  rotulo,
  agendamentos,
  colunas,
  colunaDe,
  selecionado,
  aoSelecionar,
}: {
  rotulo: string;
  agendamentos: T[];
  colunas: Coluna[];
  colunaDe: (agendamento: T) => string;
  selecionado: string;
  aoSelecionar: (id: string) => void;
}) {
  if (agendamentos.length === 0) return null;

  const inicios = agendamentos.map((a) => minutosDoDia(a.inicio, a.fuso));
  const fins = agendamentos.map((a, i) => inicios[i]! + duracao(a));
  const abre = Math.floor(Math.min(...inicios) / MEIA_HORA) * MEIA_HORA;
  const fecha = Math.ceil(Math.max(...fins) / MEIA_HORA) * MEIA_HORA;
  const linhas = Array.from({ length: (fecha - abre) / MEIA_HORA }, (_, i) => abre + i * MEIA_HORA);

  return (
    <div
      role="group"
      aria-label={rotulo}
      className="grade"
      style={{ gridTemplateColumns: `3.5rem repeat(${colunas.length}, minmax(9rem, 1fr))` }}
    >
      <span />
      {colunas.map(({ chave, rotulo }) => (
        <span key={chave} role="columnheader" className="grade-cabeca">
          {rotulo}
        </span>
      ))}
      <div className="grade-horas">
        {linhas.map((minutos) => (
          <span key={minutos} role="rowheader" style={{ height: `${LINHA}rem` }}>
            {texto(minutos)}
          </span>
        ))}
      </div>
      {colunas.map(({ chave }) => (
        <div
          key={chave}
          data-coluna={chave}
          className="grade-coluna"
          style={{ height: `${linhas.length * LINHA}rem` }}
        >
          {agendamentos.map((a, i) =>
            colunaDe(a) !== chave ? null : (
              <button
                key={a.id}
                type="button"
                className={`grade-bloco ${a.situacao ?? "agendado"}`}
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
