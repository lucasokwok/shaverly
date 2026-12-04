import { useEffect, useState } from "react";
import { buscarPlanosDaBarbearia, explicar, type Plano } from "./api.js";
import { ListaDePlanos } from "./ListaDePlanos.js";

// Os planos da barbearia escolhida pelo cliente (RD-023). Sem planos, nada aparece.
export function PlanosDaBarbearia({ barbeariaId }: { barbeariaId: string }) {
  const [planos, setPlanos] = useState<Plano[]>([]);
  const [falha, setFalha] = useState("");

  useEffect(() => {
    buscarPlanosDaBarbearia(barbeariaId).then(setPlanos, (erro) => setFalha(explicar(erro)));
  }, [barbeariaId]);

  if (falha) return <p role="alert">{falha}</p>;
  if (planos.length === 0) return null;
  return (
    <>
      <h4>Planos</h4>
      <ListaDePlanos planos={planos} />
    </>
  );
}
