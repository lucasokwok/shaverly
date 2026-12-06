import { useEffect, useState, type FormEvent } from "react";
import {
  buscarBarbeiros,
  explicar,
  salvarBarbeiro,
  type Barbeiro,
  type Escala,
} from "./api.js";
import { ConviteNoQuadro } from "./ConviteNoQuadro.js";
import { FotoNoQuadro } from "./FotoNoQuadro.js";
import { tomDoAviso } from "./textos.js";

// De segunda a domingo; o numero e o dia da semana, com 0 no domingo.
const dias: [number, string][] = [
  [1, "Segunda"],
  [2, "Terça"],
  [3, "Quarta"],
  [4, "Quinta"],
  [5, "Sexta"],
  [6, "Sábado"],
  [0, "Domingo"],
];

// Cada dia na tela: se trabalha e os campos dos dois turnos (inicio, fim, inicio, fim).
type Dia = { dia: number; trabalha: boolean; horas: [string, string, string, string] };

const naTela = (escala: Escala): Dia[] =>
  dias.map(([dia]) => {
    const turnos = escala.find((d) => d.dia === dia)?.turnos ?? [];
    const [um, dois] = turnos;
    return {
      dia,
      trabalha: turnos.length > 0,
      horas: [um?.inicio ?? "", um?.fim ?? "", dois?.inicio ?? "", dois?.fim ?? ""],
    };
  });

// O segundo turno em branco nao vai; o preenchido pela metade, ou o dia marcado sem nenhum
// horario, vai, e o servidor recusa.
const lida = (semana: Dia[]): Escala =>
  semana
    .filter((d) => d.trabalha)
    .map(({ dia, horas: [a, b, c, d] }) => ({
      dia,
      turnos: [
        { inicio: a, fim: b },
        { inicio: c, fim: d },
      ].filter((t, n) => t.inicio || t.fim || (n === 0 && !c && !d)),
    }))
    .sort((a, b) => a.dia - b.dia);

// Os barbeiros e a escala semanal de cada um, somente para o dono (RD-026).
export function Barbeiros({ aoMudar }: { aoMudar: () => void }) {
  const [dados, setDados] = useState<{ barbeiros: Barbeiro[]; escalaPadrao: Escala } | null>(null);
  const [falha, setFalha] = useState("");
  // Cada barbeiro criado ou salvo recarrega a lista.
  const [versao, setVersao] = useState(0);
  const mudou = () => {
    setVersao((v) => v + 1);
    aoMudar();
  };

  useEffect(() => {
    buscarBarbeiros().then(setDados, (erro) => setFalha(explicar(erro)));
  }, [versao]);

  return (
    <section aria-label="Barbeiros">
      {falha && <p role="alert">{falha}</p>}
      {dados && (
        <div className="quadros">
          {dados.barbeiros.map((b) => (
            <Quadro key={b.id} barbeiro={b} escala={b.escala} aoSalvar={mudou} />
          ))}
          <Quadro escala={dados.escalaPadrao} aoSalvar={mudou} />
        </div>
      )}
    </section>
  );
}

// O quadro de um barbeiro ou, sem ele, o do novo.
function Quadro({
  barbeiro,
  escala,
  aoSalvar,
}: {
  barbeiro?: Barbeiro;
  escala: Escala;
  aoSalvar: () => void;
}) {
  const [nome, setNome] = useState(barbeiro?.nome ?? "");
  const [semana, setSemana] = useState(() => naTela(escala));
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState("");
  const id = barbeiro?.id ?? "novo";
  const titulo = barbeiro?.nome ?? "Novo barbeiro";

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    setAviso("");
    setEnviando(true);
    try {
      await salvarBarbeiro(barbeiro?.id ?? null, { nome, escala: lida(semana) });
      if (barbeiro) {
        setAviso("Salvo.");
      } else {
        setNome("");
        setSemana(naTela(escala));
      }
      aoSalvar();
    } catch (erro) {
      setAviso(explicar(erro));
    }
    setEnviando(false);
  }

  const mudarDia = (dia: number, mudanca: Partial<Dia>) => {
    setAviso("");
    setSemana(semana.map((d) => (d.dia === dia ? { ...d, ...mudanca } : d)));
  };
  const campos = ["início do 1º turno", "fim do 1º turno", "início do 2º turno", "fim do 2º turno"];

  return (
    <form className="formulario" aria-label={titulo} onSubmit={(e) => void salvar(e)}>
      <h2>{titulo}</h2>
      <p>
        <label htmlFor={`barbeiro-${id}`}>Nome</label>{" "}
        <input
          id={`barbeiro-${id}`}
          required
          maxLength={120}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
        />
      </p>
      {semana.map((d) => {
        const rotulo = dias.find(([n]) => n === d.dia)![1];
        return (
          <div key={d.dia} className="dia">
            <label className="marcar">
              <input
                type="checkbox"
                checked={d.trabalha}
                onChange={(e) => mudarDia(d.dia, { trabalha: e.target.checked })}
              />{" "}
              {rotulo}
            </label>
            {d.trabalha && (
              <div className="turnos">
                {campos.map((campo, n) => (
                  <span key={campo}>
                    {n === 2 ? "e " : n > 0 ? "às " : ""}
                    <input
                      type="time"
                      aria-label={`${rotulo}: ${campo}`}
                      value={d.horas[n]}
                      onChange={(e) => {
                        const horas = [...d.horas] as Dia["horas"];
                        horas[n] = e.target.value;
                        mudarDia(d.dia, { horas });
                      }}
                    />
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}
      <div className="acoes">
        <button disabled={enviando}>{barbeiro ? "Salvar" : "Cadastrar barbeiro"}</button>
      </div>
      {aviso && <p role="alert" className={tomDoAviso(aviso)}>{aviso}</p>}
      {barbeiro && <FotoNoQuadro barbeiro={barbeiro} aoMudar={aoSalvar} />}
      {barbeiro && <ConviteNoQuadro barbeiro={barbeiro} aoMudar={aoSalvar} />}
    </form>
  );
}
