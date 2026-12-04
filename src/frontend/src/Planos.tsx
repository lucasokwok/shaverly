import { useEffect, useState, type FormEvent } from "react";
import { buscarPlanos, criarPlano, explicar, type Plano, type Servico } from "./api.js";
import { moeda } from "./textos.js";

// O dono cria os planos da barbearia e os ve, do menor para o maior preco (RF-078, RF-079).
export function Planos({ servicos }: { servicos: Servico[] }) {
  const [planos, setPlanos] = useState<Plano[] | null>(null);
  const [falha, setFalha] = useState("");
  // Cada plano criado recarrega a lista.
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    buscarPlanos().then(setPlanos, (erro) => setFalha(explicar(erro)));
  }, [versao]);

  return (
    <section>
      <h2>Planos</h2>
      {falha && <p role="alert">{falha}</p>}
      {planos?.length === 0 && <p>Nenhum plano criado.</p>}
      <ul>
        {planos?.map((p) => (
          <li key={p.id}>
            <strong>{p.nome}</strong> · {moeda.format(p.precoCentavos / 100)} por mês
            {p.descricao && <p>{p.descricao}</p>}
            <ul>
              {p.servicos.map((s) => (
                <li key={s.servicoId}>
                  {s.nome}: {s.cotaTitular} do titular, {s.cotaDependentes} dos dependentes
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <NovoPlano servicos={servicos} aoCriar={() => setVersao((v) => v + 1)} />
    </section>
  );
}

function NovoPlano({ servicos, aoCriar }: { servicos: Servico[]; aoCriar: () => void }) {
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [preco, setPreco] = useState("");
  // Por servico; o campo vazio vale zero.
  const [titular, setTitular] = useState<Record<string, string>>({});
  const [dependentes, setDependentes] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);
  const [recusa, setRecusa] = useState("");

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setRecusa("");
    setEnviando(true);
    try {
      await criarPlano({
        nome,
        descricao,
        precoCentavos: Math.round(Number(preco) * 100),
        servicos: servicos.map((s) => ({
          servicoId: s.id,
          cotaTitular: Number(titular[s.id] ?? 0),
          cotaDependentes: Number(dependentes[s.id] ?? 0),
        })),
      });
      setNome("");
      setDescricao("");
      setPreco("");
      setTitular({});
      setDependentes({});
      aoCriar();
    } catch (erro) {
      setRecusa(explicar(erro));
    }
    setEnviando(false);
  }

  const cota = (
    rotulo: string,
    valores: Record<string, string>,
    mudar: (novos: Record<string, string>) => void,
    id: string,
  ) => (
    <label>
      {rotulo}{" "}
      <input
        type="number"
        min={0}
        max={1000}
        step={1}
        placeholder="0"
        value={valores[id] ?? ""}
        onChange={(e) => mudar({ ...valores, [id]: e.target.value })}
      />
    </label>
  );

  return (
    <form onSubmit={(e) => void enviar(e)}>
      <h3>Novo plano</h3>
      <p>
        <label htmlFor="nome-do-plano">Nome do plano</label>{" "}
        <input
          id="nome-do-plano"
          required
          maxLength={120}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
        />
      </p>
      <p>
        <label htmlFor="preco-do-plano">Preço por mês (R$)</label>{" "}
        <input
          id="preco-do-plano"
          type="number"
          required
          min={0.01}
          max={1_000_000}
          step={0.01}
          value={preco}
          onChange={(e) => setPreco(e.target.value)}
        />
      </p>
      <p>
        <label htmlFor="descricao-do-plano">Descrição (opcional)</label>{" "}
        <textarea
          id="descricao-do-plano"
          maxLength={500}
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
        />
      </p>
      <fieldset>
        <legend>Quantidade por mês em cada serviço</legend>
        {servicos.map((s) => (
          <p key={s.id}>
            {cota(`${s.nome}: titular`, titular, setTitular, s.id)}{" "}
            {cota(`${s.nome}: dependentes`, dependentes, setDependentes, s.id)}
          </p>
        ))}
      </fieldset>
      <button disabled={enviando}>Criar plano</button>
      {recusa && <p role="alert">{recusa}</p>}
    </form>
  );
}
