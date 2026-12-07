import { useState, type FormEvent } from "react";
import { buscarHistorico, explicar, type HistoricoDoCliente } from "./api.js";
import { CartaoDeAgendamento, Valor } from "./CartaoDeAgendamento.js";
import { FiltroDeBarbeiro } from "./FiltroDeBarbeiro.js";
import { quando, situacaoLida } from "./textos.js";

export function Historico({ barbeiros }: { barbeiros?: string[] }) {
  const [telefone, setTelefone] = useState("");
  const [historico, setHistorico] = useState<HistoricoDoCliente | null>(null);
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [barbeiro, setBarbeiro] = useState("");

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
    <section aria-label="Histórico do cliente">
      <form className="barra consulta" onSubmit={(e) => void consultar(e)}>
        <p>
          <label htmlFor="telefone-do-historico">Telefone do histórico</label>{" "}
          <input
            id="telefone-do-historico"
            type="tel"
            required
            maxLength={30}
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
          />
        </p>
        <button disabled={ocupado}>Consultar</button>
      </form>
      <p role="status" className="erro">
        {aviso}
      </p>
      {historico?.cadastro === null && <p className="estado">Nenhum cadastro com este telefone.</p>}
      {historico?.cadastro && (
        <>
          <h3>Histórico de {historico.cadastro.nome}</h3>
          <FiltroDeBarbeiro barbeiros={barbeiros} valor={barbeiro} aoMudar={setBarbeiro} />
          {historico.agendamentos.length === 0 && <p className="estado">Nada no histórico ainda.</p>}
          <ul className="lista">
            {historico.agendamentos
              .filter((a) => !barbeiro || a.profissional === barbeiro)
              .map((a) => (
              <CartaoDeAgendamento
                key={a.id}
                quando={quando(a)}
                titulo={a.servico}
                detalhe={
                  <>
                    {a.dependente && `dependente ${a.dependente} · `}
                    {a.profissional} · <Valor de={a} />
                  </>
                }
                situacao={a.situacao}
                selo={situacaoLida(a)}
              />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
