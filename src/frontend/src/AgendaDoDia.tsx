import { useEffect, useState } from "react";
import { alterarSituacao, buscarAgenda, explicar, type AgendaDeUmDia } from "./api.js";
import { acoes, quando, situacoes } from "./textos.js";

export function AgendaDoDia({ versao, aoAlterar }: { versao: number; aoAlterar: () => void }) {
  // Vazio ate a pessoa escolher: o servidor decide qual dia e hoje.
  const [escolhido, setEscolhido] = useState("");
  const [agenda, setAgenda] = useState<AgendaDeUmDia | null>(null);
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    let atual = true;
    buscarAgenda(escolhido).then(
      (resposta) => atual && setAgenda(resposta),
      (erro) => atual && setAviso(explicar(erro)),
    );
    return () => {
      atual = false;
    };
  }, [escolhido, versao]);

  const dia = escolhido || (agenda?.data ?? "");
  // A lista de outro dia nao aparece enquanto a nova carrega.
  const agendamentos = agenda?.data === dia ? agenda.agendamentos : null;

  async function alterar(id: string, situacao: string) {
    setAviso("");
    setOcupado(true);
    try {
      await alterarSituacao(id, situacao);
    } catch (erro) {
      setAviso(explicar(erro));
    } finally {
      setOcupado(false);
      // Mesmo recusada, a mudanca indica que a lista pode estar desatualizada.
      aoAlterar();
    }
  }

  return (
    <section>
      <h2>Agenda</h2>
      <p>
        <label htmlFor="dia-da-agenda">Dia da agenda</label>{" "}
        <input
          id="dia-da-agenda"
          type="date"
          value={dia}
          onChange={(e) => {
            setAviso("");
            setEscolhido(e.target.value);
          }}
        />
      </p>
      <p role="status">{aviso}</p>
      {agendamentos?.length === 0 && <p>Nenhum agendamento neste dia.</p>}
      <ul>
        {agendamentos?.map((a) => (
          <li key={a.id}>
            {quando(a)} · {a.atendido}
            {a.responsavel && ` (dependente de ${a.responsavel})`} · {a.servico} ·{" "}
            {a.profissional} · {situacoes[a.situacao]}
            {!a.telefone && " · sem telefone"}{" "}
            {a.mudancas.map((nova) => (
              <button
                key={nova}
                type="button"
                disabled={ocupado}
                onClick={() => void alterar(a.id, nova)}
              >
                {acoes[nova]}
              </button>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}
