import { useState } from "react";
import { cancelarConvite, convidarBarbeiro, explicar, type Barbeiro } from "./api.js";

// O acesso do barbeiro, dentro do quadro dele (RD-026). Nada e enviado: o dono avisa por fora.
export function ConviteNoQuadro({
  barbeiro: { id, convite, temAcesso },
  aoMudar,
}: {
  barbeiro: Barbeiro;
  aoMudar: () => void;
}) {
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [recusa, setRecusa] = useState("");

  if (temAcesso) return <p>Já tem acesso ao sistema.</p>;

  async function agir(acao: () => Promise<void>) {
    setRecusa("");
    setEnviando(true);
    try {
      await acao();
      setEmail("");
      aoMudar();
    } catch (erro) {
      setRecusa(explicar(erro));
    }
    setEnviando(false);
  }
  const convidar = () => void agir(() => convidarBarbeiro(id, email.trim()));

  return (
    <>
      {convite && <p>Convite pendente: {convite}</p>}
      <p>
        <label htmlFor={`convite-${id}`}>E-mail do convite</label>{" "}
        <input
          id={`convite-${id}`}
          type="email"
          // O convite e para outra pessoa: o navegador nao sugere o e-mail do dono.
          autoComplete="off"
          spellCheck={false}
          maxLength={200}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          // O quadro e um formulario: a tecla Enter aqui convida, e nao salva a escala.
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            if (email.trim()) convidar();
          }}
        />
      </p>
      <div className="acoes">
        <button type="button" disabled={enviando || !email.trim()} onClick={convidar}>
          {convite ? "Trocar e-mail" : "Convidar"}
        </button>
        {convite && (
          <button
            type="button"
            className="destrutivo"
            disabled={enviando}
            onClick={() => void agir(() => cancelarConvite(id))}
          >
            Cancelar convite
          </button>
        )}
      </div>
      {recusa && <p role="alert">{recusa}</p>}
    </>
  );
}
