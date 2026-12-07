import { useState } from "react";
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
  // O que a pessoa digitou vale enquanto o dia nao mudar; se mudou por fora, o texto e o do dia.
  const [rascunho, setRascunho] = useState<{ texto: string; base: string } | null>(null);
  const [erro, setErro] = useState("");
  const texto = rascunho && rascunho.base === valor ? rascunho.texto : paraTexto(valor);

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
          setRascunho({ texto: novo, base: valor });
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
