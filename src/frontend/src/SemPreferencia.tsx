import { useEffect, useState, type FormEvent } from "react";
import {
  buscarSemPreferencia,
  definirSemPreferencia,
  explicar,
  type SemPreferencia as Regra,
} from "./api.js";
import { tomDoAviso } from "./textos.js";

const criterios: [Regra["criterio"], string][] = [
  ["menos-atendimentos", "Quem tem menos atendimentos no mês"],
  ["aleatorio", "Aleatoriamente"],
];

// Como o sistema escolhe o profissional de quem marca sem preferencia (RF-026, RF-028).
export function SemPreferencia({ aoMudar }: { aoMudar?: () => void }) {
  const [regra, setRegra] = useState<Regra | null>(null);
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    buscarSemPreferencia().then(setRegra, (erro) => setAviso(explicar(erro)));
  }, []);

  function mudar(nova: Partial<Regra>) {
    setAviso("");
    setRegra({ ...regra!, ...nova });
  }

  async function gravar(mudancas: Parameters<typeof definirSemPreferencia>[0], feito: string) {
    setAviso("");
    setEnviando(true);
    try {
      await definirSemPreferencia(mudancas);
      setAviso(feito);
      aoMudar?.();
    } catch (erro) {
      setAviso(explicar(erro));
    }
    setEnviando(false);
  }

  function salvar(evento: FormEvent) {
    evento.preventDefault();
    const { criterio, priorizarDestaque } = regra!;
    void gravar({ criterio, priorizarDestaque }, "Salvo.");
  }

  // O destaque vale assim que e escolhido, e fica ate o dono trocar (RD-026).
  function destacar(destaqueId: string | null) {
    mudar({ destaqueId });
    void gravar({ destaqueId }, "Destaque salvo.");
  }

  return (
    <section>
      <h2>Sem preferência</h2>
      {regra && (
        <form className="formulario" aria-label="Sem preferência" onSubmit={salvar}>
          <p>
            <label htmlFor="destaque">Destaque</label>{" "}
            <select
              id="destaque"
              value={regra.destaqueId ?? ""}
              disabled={enviando}
              onChange={(e) => destacar(e.target.value || null)}
            >
              <option value="">Nenhum</option>
              {regra.profissionais.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>
          </p>
          <fieldset className="cotas">
            <legend>Quando o cliente não escolhe o profissional, marcar com</legend>
            {criterios.map(([valor, rotulo]) => (
              <label key={valor} className="marcar">
                <input
                  type="radio"
                  name="criterio"
                  checked={regra.criterio === valor}
                  onChange={() => mudar({ criterio: valor })}
                />{" "}
                {rotulo}
              </label>
            ))}
            <label className="marcar">
              <input
                type="checkbox"
                checked={regra.priorizarDestaque}
                onChange={(e) => mudar({ priorizarDestaque: e.target.checked })}
              />{" "}
              Priorizar o destaque
            </label>
          </fieldset>
          <div className="acoes">
            <button disabled={enviando}>Salvar</button>
          </div>
        </form>
      )}
      {aviso && <p role="alert" className={tomDoAviso(aviso)}>{aviso}</p>}
    </section>
  );
}
