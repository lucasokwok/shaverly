import { useEffect, useState, type FormEvent } from "react";
import {
  buscarServicos,
  configurarServico,
  explicar,
  type ServicoDoDono,
  type ServicosDoDono,
} from "./api.js";
import { moeda } from "./textos.js";

// As comissoes de cada servico e quem o realiza, somente para o dono (RD-024).
export function Servicos({ aoMudar }: { aoMudar: () => void }) {
  const [dados, setDados] = useState<ServicosDoDono | null>(null);
  const [falha, setFalha] = useState("");

  useEffect(() => {
    buscarServicos().then(setDados, (erro) => setFalha(explicar(erro)));
  }, []);

  return (
    <section>
      <h2>Serviços</h2>
      {falha && <p role="alert">{falha}</p>}
      {dados?.servicos.map((s) => (
        <Servico key={s.id} servico={s} profissionais={dados.profissionais} aoSalvar={aoMudar} />
      ))}
    </section>
  );
}

function Servico({
  servico,
  profissionais,
  aoSalvar,
}: {
  servico: ServicoDoDono;
  profissionais: ServicosDoDono["profissionais"];
  aoSalvar: () => void;
}) {
  const [avulso, setAvulso] = useState(String(servico.comissaoAvulso));
  const [plano, setPlano] = useState(String(servico.comissaoPlano));
  const [quemFaz, setQuemFaz] = useState(servico.profissionais);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState("");

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    setAviso("");
    setEnviando(true);
    try {
      await configurarServico(servico.id, {
        comissaoAvulso: Number(avulso),
        comissaoPlano: Number(plano),
        profissionais: quemFaz,
      });
      setAviso("Salvo.");
      aoSalvar();
    } catch (erro) {
      setAviso(explicar(erro));
    }
    setEnviando(false);
  }

  const porcentagem = (rotulo: string, valor: string, mudar: (novo: string) => void) => (
    <label>
      {rotulo}{" "}
      <input
        type="number"
        required
        min={0}
        max={100}
        step={1}
        value={valor}
        onChange={(e) => mudar(e.target.value)}
      />
    </label>
  );

  return (
    <form onSubmit={(e) => void salvar(e)}>
      <fieldset>
        <legend>
          {servico.nome} · {servico.duracaoMinutos} min ·{" "}
          {moeda.format(servico.precoCentavos / 100)}
        </legend>
        <p>
          Comissão: {porcentagem("Avulso (%)", avulso, setAvulso)}{" "}
          {porcentagem("Pelo plano (%)", plano, setPlano)}
        </p>
        <p>
          Quem realiza:{" "}
          {profissionais.map((p) => (
            <label key={p.id}>
              <input
                type="checkbox"
                checked={quemFaz.includes(p.id)}
                onChange={(e) =>
                  setQuemFaz(
                    e.target.checked ? [...quemFaz, p.id] : quemFaz.filter((id) => id !== p.id),
                  )
                }
              />{" "}
              {p.nome}{" "}
            </label>
          ))}
        </p>
        {quemFaz.length === 0 && <p>Sem barbeiro, este serviço não aparece para agendar.</p>}
        <button disabled={enviando}>Salvar</button>
        {aviso && <p role="alert">{aviso}</p>}
      </fieldset>
    </form>
  );
}
