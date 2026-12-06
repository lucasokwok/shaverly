import { Fragment, useEffect, useState, type FormEvent } from "react";
import {
  buscarPlanos,
  criarPlano,
  explicar,
  mudarVendaDoPlano,
  type Plano,
  type Servico,
} from "./api.js";
import { ListaDePlanos } from "./ListaDePlanos.js";

// O dono cria os planos da barbearia e os ve, do menor para o maior preco (RF-078, RF-079).
export function Planos({ servicos }: { servicos: Servico[] }) {
  const [planos, setPlanos] = useState<Plano[] | null>(null);
  const [falha, setFalha] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [recusa, setRecusa] = useState("");
  // Cada plano criado ou mudado recarrega a lista.
  const [versao, setVersao] = useState(0);
  const [criando, setCriando] = useState(false);

  useEffect(() => {
    buscarPlanos().then(setPlanos, (erro) => setFalha(explicar(erro)));
  }, [versao]);

  // Sem confirmacao: uma acao desfaz a outra, e nenhum assinante e afetado (RF-078).
  async function mudar({ id, desativado }: Plano) {
    setRecusa("");
    setOcupado(true);
    try {
      await mudarVendaDoPlano(id, desativado ? "reativacao" : "desativacao");
    } catch (erro) {
      setRecusa(explicar(erro));
    }
    setOcupado(false);
    setVersao((v) => v + 1);
  }

  return (
    <section aria-label="Planos">
      <div className="barra direita">
        <button type="button" className="principal" onClick={() => setCriando(true)}>
          Novo plano
        </button>
      </div>
      {criando && (
        <NovoPlano
          servicos={servicos}
          aoFechar={() => setCriando(false)}
          aoCriar={() => {
            setCriando(false);
            setVersao((v) => v + 1);
          }}
        />
      )}
      {recusa && <p role="alert">{recusa}</p>}
      {falha && <p role="alert">{falha}</p>}
      {planos?.length === 0 && <p className="estado">Nenhum plano criado.</p>}
      {planos && (
        <ListaDePlanos
          planos={planos}
          acao={(p) => (
            <button type="button" disabled={ocupado} onClick={() => void mudar(p)}>
              {p.desativado ? "Reativar" : "Desativar"}
            </button>
          )}
        />
      )}
    </section>
  );
}

// Aberto por um botao; fechar descarta o que foi digitado (decisao 17).
function NovoPlano({
  servicos,
  aoCriar,
  aoFechar,
}: {
  servicos: Servico[];
  aoCriar: () => void;
  aoFechar: () => void;
}) {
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
      aoCriar();
    } catch (erro) {
      setRecusa(explicar(erro));
      setEnviando(false);
    }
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
    <form className="formulario" aria-label="Novo plano" onSubmit={(e) => void enviar(e)}>
      <h2>Novo plano</h2>
      <div className="grade">
        <p>
          <label htmlFor="nome-do-plano">Nome do plano</label>{" "}
          <input
            id="nome-do-plano"
            autoFocus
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
      </div>
      <p>
        <label htmlFor="descricao-do-plano">Descrição (opcional)</label>{" "}
        <textarea
          id="descricao-do-plano"
          maxLength={500}
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
        />
      </p>
      <fieldset className="cotas">
        <legend>Quantidade por mês em cada serviço</legend>
        {servicos.map((s) => (
          <Fragment key={s.id}>
            {cota(`${s.nome}: titular`, titular, setTitular, s.id)}
            {cota(`${s.nome}: dependentes`, dependentes, setDependentes, s.id)}
          </Fragment>
        ))}
      </fieldset>
      {recusa && <p role="alert">{recusa}</p>}
      <div className="acoes">
        <button disabled={enviando}>Criar plano</button>
        <button type="button" onClick={aoFechar}>
          Fechar
        </button>
      </div>
    </form>
  );
}
