import { useState, type FormEvent } from "react";
import { buscarHistorico, explicar, type HistoricoDoCliente } from "./api.js";
import { moeda, quando, situacoes } from "./textos.js";

export function Historico() {
  const [telefone, setTelefone] = useState("");
  const [historico, setHistorico] = useState<HistoricoDoCliente | null>(null);
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function consultar(evento: FormEvent) {
    evento.preventDefault();
    setAviso("");
    setHistorico(null);
    setOcupado(true);
    try {
      setHistorico(await buscarHistorico(telefone.trim()));
    } catch (erro) {
      setAviso(explicar(erro));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section>
      <h2>Histórico do cliente</h2>
      <form onSubmit={(e) => void consultar(e)}>
        <p>
          <label htmlFor="telefone-do-historico">Telefone do histórico</label>{" "}
          <input
            id="telefone-do-historico"
            type="tel"
            required
            maxLength={30}
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
          />{" "}
          <button disabled={ocupado}>Consultar</button>
        </p>
      </form>
      <p role="status">{aviso}</p>
      {historico?.cadastro === null && <p>Nenhum cadastro com este telefone.</p>}
      {historico?.cadastro && (
        <>
          <h3>Histórico de {historico.cadastro.nome}</h3>
          {historico.agendamentos.length === 0 && <p>Nada no histórico ainda.</p>}
          <ul>
            {historico.agendamentos.map((a) => (
              <li key={a.id}>
                {quando(a)}
                {a.dependente && ` · dependente ${a.dependente}`} · {a.servico} ·{" "}
                {a.profissional} · {moeda.format(a.precoCentavos / 100)} · {situacoes[a.situacao]}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
