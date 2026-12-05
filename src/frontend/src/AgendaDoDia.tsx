import { useEffect, useState } from "react";
import { alterarSituacao, buscarAgenda, explicar, type AgendaDeUmDia } from "./api.js";
import { quando, rotuloDaMudanca, situacaoLida } from "./textos.js";

export function AgendaDoDia({ versao, aoAlterar }: { versao: number; aoAlterar: () => void }) {
  // Vazio ate a pessoa escolher: o servidor decide qual dia e hoje.
  const [escolhido, setEscolhido] = useState("");
  const [agenda, setAgenda] = useState<AgendaDeUmDia | null>(null);
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);
  // O agendamento cujo cancelamento aguarda confirmacao.
  const [aCancelar, setACancelar] = useState("");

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
    setACancelar("");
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
            setACancelar("");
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
            {a.peloPlano && "pelo plano · "}
            {a.naoPago && "não pago · "}
            {a.profissional} ·{" "}
            {a.canceladoPor === "cliente" ? "Cancelado pelo cliente" : situacaoLida(a)} ·{" "}
            {a.telefone ?? "sem telefone"}{" "}
            {aCancelar === a.id ? (
              <>
                <strong>Cancelar este agendamento?</strong>{" "}
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={() => void alterar(a.id, "cancelado")}
                >
                  Confirmar cancelamento
                </button>{" "}
                <button type="button" onClick={() => setACancelar("")}>
                  Voltar
                </button>
              </>
            ) : (
              a.mudancas.map((nova) => (
                <button
                  key={nova}
                  type="button"
                  disabled={ocupado}
                  onClick={() =>
                    nova === "cancelado" ? setACancelar(a.id) : void alterar(a.id, nova)
                  }
                >
                  {rotuloDaMudanca(a.situacao, nova)}
                </button>
              ))
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
