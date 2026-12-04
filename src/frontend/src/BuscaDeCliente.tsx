import { useEffect, useState } from "react";
import { buscarFichas, explicar, type BuscaDeFichas, type Ficha } from "./api.js";

const MINIMO = 3;

// A lista filtrada enquanto se digita; a escolha e o clique de quem atende (RF-076).
export function ResultadosDaBusca({
  busca,
  aoEscolher,
}: {
  busca: BuscaDeFichas;
  aoEscolher: (ficha: Ficha) => void;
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
  if (resposta.fichas.length === 0) return <p>Nenhum cliente encontrado.</p>;
  return (
    <ul aria-label="Clientes encontrados">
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
