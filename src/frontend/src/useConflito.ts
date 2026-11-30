import { useEffect, useState } from "react";
import { buscarConflito, explicar, type Conflito } from "./api.js";

type Consulta = Parameters<typeof buscarConflito>[0];

// Consulta as reservas do telefone no horario escolhido. Sem consulta, nao ha o que conferir.
export function useConflito(consulta: Consulta | null) {
  const [resposta, setResposta] = useState<{ chave: string; conflito: Conflito } | null>(null);
  const [falha, setFalha] = useState("");
  const chave = consulta ? JSON.stringify(consulta) : "";

  useEffect(() => {
    let atual = true;
    setResposta(null);
    setFalha("");
    if (chave) {
      buscarConflito(JSON.parse(chave) as Consulta).then(
        (conflito) => atual && setResposta({ chave, conflito }),
        (erro) => {
          if (!atual) return;
          // Sem a consulta, o servidor ainda recusa ao salvar.
          setFalha(explicar(erro));
          setResposta({ chave, conflito: { recusa: null } });
        },
      );
    }
    return () => {
      atual = false;
    };
  }, [chave]);

  const conflito = resposta?.chave === chave ? resposta.conflito : null;
  return { conflito, pendente: chave !== "" && !conflito, falha };
}
