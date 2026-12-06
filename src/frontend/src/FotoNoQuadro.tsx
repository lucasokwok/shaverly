import { useState } from "react";
import { explicar, mensagens, Recusa, removerFoto, salvarFoto, type Barbeiro } from "./api.js";
import { reduzirFoto, TAMANHO_DO_ARQUIVO, TIPOS_DE_FOTO } from "./foto.js";

// A foto do barbeiro, dentro do quadro dele (RD-026).
export function FotoNoQuadro({
  barbeiro: { id, nome, foto },
  aoMudar,
}: {
  barbeiro: Barbeiro;
  aoMudar: () => void;
}) {
  const [enviando, setEnviando] = useState(false);
  const [recusa, setRecusa] = useState("");

  async function agir(acao: () => Promise<void>) {
    setRecusa("");
    setEnviando(true);
    try {
      await acao();
      aoMudar();
    } catch (erro) {
      setRecusa(explicar(erro));
    }
    setEnviando(false);
  }

  function enviar(arquivo: File) {
    if (!TIPOS_DE_FOTO.includes(arquivo.type)) return setRecusa(mensagens["foto-invalida"]!);
    if (arquivo.size > TAMANHO_DO_ARQUIVO) return setRecusa("A foto deve ter até 5 MB.");
    void agir(async () => {
      // O arquivo com o tipo certo pode nao ser uma imagem que o navegador leia.
      const reduzida = await reduzirFoto(arquivo).catch(() => null);
      if (reduzida) return salvarFoto(id, reduzida);
      throw new Recusa(mensagens["foto-invalida"]);
    });
  }

  return (
    <>
      <div className="foto">
        {foto ? (
          <img className="avatar" src={foto} alt={`Foto de ${nome}`} width={64} height={64} />
        ) : (
          <span className="avatar" aria-hidden="true">
            {Array.from(nome)[0]?.toUpperCase()}
          </span>
        )}
        <p>
          <label htmlFor={`foto-${id}`}>Foto</label>{" "}
          <input
            id={`foto-${id}`}
            type="file"
            accept={TIPOS_DE_FOTO.join(",")}
            disabled={enviando}
            onChange={(e) => {
              const arquivo = e.target.files?.[0];
              // Assim o mesmo arquivo pode ser escolhido de novo.
              e.target.value = "";
              if (arquivo) enviar(arquivo);
            }}
          />
        </p>
        {foto && (
          <button type="button" disabled={enviando} onClick={() => void agir(() => removerFoto(id))}>
            Remover foto
          </button>
        )}
      </div>
      {recusa && <p role="alert">{recusa}</p>}
    </>
  );
}
