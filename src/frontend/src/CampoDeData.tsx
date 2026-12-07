import { useEffect, useState } from "react";
import { deTexto, mascarar, paraTexto } from "./data.js";

// Campo de data digitado em dd/mm/aaaa. So avisa uma data completa e valida; limpar o campo limpa o dia.
export function CampoDeData({
  id,
  valor,
  aoMudar,
}: {
  id: string;
  valor: string;
  aoMudar: (iso: string) => void;
}) {
  const [texto, setTexto] = useState(paraTexto(valor));
  const [erro, setErro] = useState("");

  // Se o dia mudou por fora (outro botao, outro campo), o texto acompanha.
  useEffect(() => {
    setTexto((atual) => (deTexto(atual) === valor ? atual : paraTexto(valor)));
  }, [valor]);

  const invalida = "Informe uma data válida, no formato dd/mm/aaaa.";

  return (
    <>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="dd/mm/aaaa"
        maxLength={10}
        value={texto}
        aria-invalid={erro ? true : undefined}
        onChange={(e) => {
          const novo = mascarar(e.target.value);
          setTexto(novo);
          if (novo === "") {
            setErro("");
            aoMudar("");
          } else if (novo.length === 10) {
            const iso = deTexto(novo);
            setErro(iso ? "" : invalida);
            if (iso) aoMudar(iso);
          } else {
            setErro("");
          }
        }}
        onBlur={() => {
          if (texto !== "" && deTexto(texto) === null) setErro(invalida);
        }}
      />
      {erro && <span role="alert"> {erro}</span>}
    </>
  );
}
