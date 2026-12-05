import { useEffect, useState, type FormEvent } from "react";
import { buscarCriterio, definirCriterio, explicar, type Criterio } from "./api.js";

const criterios: [Criterio, string][] = [
  ["menos-atendimentos", "Quem tem menos atendimentos no mês"],
  ["aleatorio", "Aleatoriamente"],
];

// Como o sistema escolhe o profissional de quem marca sem preferencia (RF-028).
export function SemPreferencia() {
  const [criterio, setCriterio] = useState<Criterio | null>(null);
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    buscarCriterio().then(setCriterio, (erro) => setAviso(explicar(erro)));
  }, []);

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    setAviso("");
    setEnviando(true);
    try {
      await definirCriterio(criterio!);
      setAviso("Salvo.");
    } catch (erro) {
      setAviso(explicar(erro));
    }
    setEnviando(false);
  }

  return (
    <section>
      <h2>Sem preferência</h2>
      {criterio && (
        <form onSubmit={(e) => void salvar(e)}>
          <fieldset>
            <legend>Quando o cliente não escolhe o profissional, marcar com</legend>
            {criterios.map(([valor, rotulo]) => (
              <p key={valor}>
                <label>
                  <input
                    type="radio"
                    name="criterio"
                    checked={criterio === valor}
                    onChange={() => {
                      setAviso("");
                      setCriterio(valor);
                    }}
                  />{" "}
                  {rotulo}
                </label>
              </p>
            ))}
            <button disabled={enviando}>Salvar</button>
          </fieldset>
        </form>
      )}
      {aviso && <p role="alert">{aviso}</p>}
    </section>
  );
}
