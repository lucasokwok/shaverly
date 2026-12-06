import { useEffect, useState, type FormEvent } from "react";
import { buscarFichas, explicar, type BuscaDeFichas, type Ficha } from "./api.js";

const MINIMO = 3;

// A lista filtrada enquanto se digita; a escolha e o clique de quem atende (RF-076).
export function ResultadosDaBusca({
  busca,
  aoEscolher,
  aoCadastrar,
}: {
  busca: BuscaDeFichas;
  aoEscolher: (ficha: Ficha) => void;
  aoCadastrar: () => void;
}) {
  const [resposta, setResposta] = useState<{ chave: string; fichas: Ficha[]; falha: string } | null>(
    null,
  );
  const consultar = Object.values(busca).some((valor) => valor.trim().length >= MINIMO);
  const chave = consultar ? JSON.stringify(busca) : "";

  useEffect(() => {
    let atual = true;
    if (chave) {
      buscarFichas(JSON.parse(chave) as BuscaDeFichas).then(
        (fichas) => atual && setResposta({ chave, fichas, falha: "" }),
        (erro) => atual && setResposta({ chave, fichas: [], falha: explicar(erro) }),
      );
    }
    // A resposta de um texto ja alterado e descartada.
    return () => {
      atual = false;
    };
  }, [chave]);

  if (!chave || resposta?.chave !== chave) return null;
  if (resposta.falha) return <p role="alert">{resposta.falha}</p>;
  if (resposta.fichas.length === 0) {
    return (
      <p>
        Nenhum cliente encontrado.{" "}
        <button type="button" onClick={aoCadastrar}>
          Cadastrar novo cliente
        </button>
      </p>
    );
  }
  return (
    <ul className="clientes" aria-label="Clientes encontrados">
      {resposta.fichas.map((ficha) => (
        <li key={ficha.telefone}>
          <button type="button" onClick={() => aoEscolher(ficha)}>
            {[ficha.nome, ficha.telefone, ficha.login].filter(Boolean).join(" · ")}
          </button>
        </li>
      ))}
    </ul>
  );
}

// Cliente novo, com nome e telefone (RF-077, RD-022).
export function NovoCliente({
  inicial,
  ocupado,
  aoSalvar,
  aoVoltar,
}: {
  inicial: { nome: string; telefone: string };
  ocupado: boolean;
  aoSalvar: (ficha: { nome: string; telefone: string }) => void;
  aoVoltar: () => void;
}) {
  const [ficha, setFicha] = useState(inicial);
  const campo = (chave: "nome" | "telefone", rotulo: string) => (
    <p>
      <label htmlFor={`novo-${chave}`}>{rotulo}</label>{" "}
      <input
        id={`novo-${chave}`}
        required
        maxLength={chave === "nome" ? 120 : 30}
        value={ficha[chave]}
        onChange={(e) => setFicha({ ...ficha, [chave]: e.target.value })}
      />
    </p>
  );

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    aoSalvar(ficha);
  }

  return (
    <form onSubmit={enviar}>
      <div className="grade">
        {campo("nome", "Nome do cliente")}
        {campo("telefone", "Telefone do cliente")}
      </div>
      <div className="acoes">
        <button disabled={ocupado}>Salvar cliente</button>
        <button type="button" onClick={aoVoltar}>
          Voltar à busca
        </button>
      </div>
    </form>
  );
}
