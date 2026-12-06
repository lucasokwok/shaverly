import { useEffect, useState, type FormEvent } from "react";
import {
  buscarServicos,
  configurarServico,
  criarServico,
  explicar,
  type ServicoDoDono,
  type ServicosDoDono,
} from "./api.js";
import { Rolagem } from "./Rolagem.js";
import { moeda, tomDoAviso } from "./textos.js";

// Os servicos, com as comissoes e quem realiza cada um, somente para o dono (RD-024).
export function Servicos({ aoMudar }: { aoMudar: () => void }) {
  const [dados, setDados] = useState<ServicosDoDono | null>(null);
  const [falha, setFalha] = useState("");
  // Cada servico criado ou salvo recarrega a lista.
  const [versao, setVersao] = useState(0);
  const mudou = () => {
    setVersao((v) => v + 1);
    aoMudar();
  };

  useEffect(() => {
    buscarServicos().then(setDados, (erro) => setFalha(explicar(erro)));
  }, [versao]);

  return (
    <section aria-label="Serviços">
      {falha && <p role="alert">{falha}</p>}
      {dados && dados.servicos.length > 0 && <Resumo {...dados} />}
      {dados?.servicos.map((s) => (
        <Servico key={s.id} servico={s} profissionais={dados.profissionais} aoSalvar={mudou} />
      ))}
      <NovoServico aoCriar={mudou} />
    </section>
  );
}

function Resumo({ servicos, profissionais }: ServicosDoDono) {
  const quemFaz = (ids: string[]) =>
    profissionais
      .filter((p) => ids.includes(p.id))
      .map((p) => p.nome)
      .join(", ");
  return (
    <Rolagem rotulo="Serviços">
      <table className="textos">
        <thead>
          <tr>
            <th scope="col">Nome</th>
            <th scope="col">Duração</th>
            <th scope="col">Preço</th>
            <th scope="col">Avulso (%)</th>
            <th scope="col">Pelo plano (%)</th>
            <th scope="col">Quem realiza</th>
          </tr>
        </thead>
        <tbody>
          {servicos.map((s) => (
            <tr key={s.id}>
              <th scope="row">{s.nome}</th>
              <td>{s.duracaoMinutos} min</td>
              <td>{moeda.format(s.precoCentavos / 100)}</td>
              <td>{s.comissaoAvulso}</td>
              <td>{s.comissaoPlano}</td>
              <td>{quemFaz(s.profissionais) || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Rolagem>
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
  const [campos, setCampos] = useState<Campos>({
    nome: servico.nome,
    duracao: String(servico.duracaoMinutos),
    preco: (servico.precoCentavos / 100).toFixed(2),
  });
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
        dados: lidos(campos),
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

  const titulo = `${servico.nome} · ${servico.duracaoMinutos} min · ${moeda.format(servico.precoCentavos / 100)}`;

  return (
    <form className="formulario" aria-label={titulo} onSubmit={(e) => void salvar(e)}>
      <h2>{titulo}</h2>
      <CamposDoServico id={servico.id} campos={campos} aoMudar={setCampos} />
      <fieldset className="cotas">
        <legend>Comissão</legend>
        {porcentagem("Avulso (%)", avulso, setAvulso)}
        {porcentagem("Pelo plano (%)", plano, setPlano)}
      </fieldset>
      <fieldset className="cotas">
        <legend>Quem realiza:</legend>
        {profissionais.map((p) => (
          <label key={p.id} className="marcar">
            <input
              type="checkbox"
              checked={quemFaz.includes(p.id)}
              onChange={(e) =>
                setQuemFaz(
                  e.target.checked ? [...quemFaz, p.id] : quemFaz.filter((id) => id !== p.id),
                )
              }
            />{" "}
            {p.nome}
          </label>
        ))}
      </fieldset>
      {quemFaz.length === 0 && (
        <p className="atencao">Sem barbeiro, este serviço não aparece para agendar.</p>
      )}
      <div className="acoes">
        <button disabled={enviando}>Salvar</button>
      </div>
      {aviso && <p role="alert" className={tomDoAviso(aviso)}>{aviso}</p>}
    </form>
  );
}

// O que se digita; o preco vai em reais.
type Campos = { nome: string; duracao: string; preco: string };

const lidos = ({ nome, duracao, preco }: Campos) => ({
  nome,
  duracaoMinutos: Number(duracao),
  precoCentavos: Math.round(Number(preco) * 100),
});

function CamposDoServico({
  id,
  campos,
  aoMudar,
}: {
  // Distingue os campos de um quadro dos de outro.
  id: string;
  campos: Campos;
  aoMudar: (novos: Campos) => void;
}) {
  const campo = (chave: keyof Campos, rotulo: string, limites: object) => (
    <p>
      <label htmlFor={`${chave}-${id}`}>{rotulo}</label>{" "}
      <input
        id={`${chave}-${id}`}
        required
        value={campos[chave]}
        onChange={(e) => aoMudar({ ...campos, [chave]: e.target.value })}
        {...limites}
      />
    </p>
  );
  return (
    <div className="grade">
      {campo("nome", "Nome", { maxLength: 120 })}
      {campo("duracao", "Duração (min)", { type: "number", min: 1, max: 480, step: 1 })}
      {campo("preco", "Preço (R$)", { type: "number", min: 0.01, max: 1_000_000, step: 0.01 })}
    </div>
  );
}

const emBranco: Campos = { nome: "", duracao: "", preco: "" };

// O servico nasce sem comissao e sem barbeiro; o dono completa no quadro dele (RD-024).
function NovoServico({ aoCriar }: { aoCriar: () => void }) {
  const [campos, setCampos] = useState(emBranco);
  const [enviando, setEnviando] = useState(false);
  const [recusa, setRecusa] = useState("");

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setRecusa("");
    setEnviando(true);
    try {
      await criarServico(lidos(campos));
      setCampos(emBranco);
      aoCriar();
    } catch (erro) {
      setRecusa(explicar(erro));
    }
    setEnviando(false);
  }

  return (
    <form className="formulario" aria-label="Novo serviço" onSubmit={(e) => void enviar(e)}>
      <h2>Novo serviço</h2>
      <CamposDoServico id="servico-novo" campos={campos} aoMudar={setCampos} />
      <div className="acoes">
        <button disabled={enviando}>Criar serviço</button>
      </div>
      {recusa && <p role="alert">{recusa}</p>}
    </form>
  );
}
