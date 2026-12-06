import { useEffect, useState } from "react";
import { buscarContaDoBalcao, explicar, gerarContaDoBalcao } from "./api.js";

type Conta = { email: string; senha?: string };

// A conta do balcao: o dono a gera e ve a senha uma unica vez (RD-027).
export function ContaDoBalcao() {
  const [conta, setConta] = useState<Conta | null>(null);
  const [carregada, setCarregada] = useState(false);
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    buscarContaDoBalcao().then(
      (email) => {
        if (email) setConta({ email });
        setCarregada(true);
      },
      (erro) => setAviso(explicar(erro)),
    );
  }, []);

  async function gerar() {
    setAviso("");
    setEnviando(true);
    try {
      setConta(await gerarContaDoBalcao());
    } catch (erro) {
      setAviso(explicar(erro));
    }
    setEnviando(false);
  }

  const copiar = (texto: string) => void navigator.clipboard.writeText(texto);

  return (
    <section>
      <h2>Conta do balcão</h2>
      {aviso && (
        <p role="alert" className="aviso erro">
          {aviso}
        </p>
      )}
      {carregada && !conta && (
        <button type="button" className="botao principal" disabled={enviando} onClick={gerar}>
          Gerar conta do balcão
        </button>
      )}
      {conta && (
        <>
          <dl>
            <dt>E-mail</dt>
            <dd>
              <span>{conta.email}</span>{" "}
              {conta.senha && (
                <button type="button" className="botao pequeno" onClick={() => copiar(conta.email)}>
                  Copiar e-mail
                </button>
              )}
            </dd>
            {conta.senha && (
              <>
                <dt>Senha</dt>
                <dd>
                  <span>{conta.senha}</span>{" "}
                  <button
                    type="button"
                    className="botao pequeno"
                    onClick={() => copiar(conta.senha!)}
                  >
                    Copiar senha
                  </button>
                </dd>
              </>
            )}
          </dl>
          <p className="aviso atencao">
            {conta.senha
              ? "Anote agora: esta senha não será mostrada de novo."
              : "Já existe uma conta do balcão nesta barbearia."}
          </p>
        </>
      )}
    </section>
  );
}
