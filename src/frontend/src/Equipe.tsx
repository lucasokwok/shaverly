import { useCallback, useEffect, useState } from "react";
import { Agenda } from "./Agenda.js";
import { buscarPerfil, type Perfil } from "./api.js";
import { Login } from "./Login.js";
import { conectar, type PerdaDeAcesso } from "./pedido.js";
import type { Sessao } from "./sessao.js";

// A mesma mensagem para credenciais erradas e conta sem acesso, para nao revelar contas.
const SEM_ACESSO = "E-mail ou senha inválidos, ou conta sem acesso.";

type Estado =
  | { tela: "conferindo" }
  | { tela: "login"; aviso: string }
  | { tela: "indisponivel" }
  | { tela: "dentro"; perfil: Perfil };

// Decide entre o login e o sistema, conforme a sessao e a liberacao de acesso.
export function Equipe({ sessao }: { sessao: Sessao }) {
  const [estado, setEstado] = useState<Estado>({ tela: "conferindo" });
  const [aviso, setAviso] = useState("");
  const [saindo, setSaindo] = useState(false);

  const perder = useCallback(
    (motivo: PerdaDeAcesso) => {
      conectar(null);
      if (motivo === "expirada") {
        setEstado({ tela: "login", aviso: "Sua sessão expirou. Entre novamente." });
        return;
      }
      // A conta sem acesso nao pode usar nada, mesmo que o encerramento falhe.
      void sessao
        .sair()
        .catch(() => {})
        .then(() => setEstado({ tela: "login", aviso: SEM_ACESSO }));
    },
    [sessao],
  );

  const conferir = useCallback(async () => {
    setAviso("");
    try {
      const token = await sessao.token();
      if (!token) return setEstado({ tela: "login", aviso: "" });
      const resposta = await buscarPerfil(token);
      if (resposta === "expirada") return setEstado({ tela: "login", aviso: "" });
      if (resposta === "sem-acesso") return perder(resposta);
      // Antes de montar as telas, que ja fazem pedidos.
      conectar({ sessao, aoPerder: perder });
      setEstado({ tela: "dentro", perfil: resposta.perfil });
    } catch {
      setEstado({ tela: "indisponivel" });
    }
  }, [sessao, perder]);

  useEffect(() => {
    void conferir();
    return () => conectar(null);
  }, [conferir]);

  async function entrar(email: string, senha: string) {
    setEstado({ tela: "login", aviso: "" });
    try {
      if (await sessao.entrar(email, senha)) await conferir();
      else setEstado({ tela: "login", aviso: SEM_ACESSO });
    } catch {
      setEstado({ tela: "login", aviso: "Não foi possível entrar. Tente de novo." });
    }
  }

  async function sair() {
    setAviso("");
    setSaindo(true);
    try {
      await sessao.sair();
      conectar(null);
      setEstado({ tela: "login", aviso: "" });
    } catch {
      setAviso("Não foi possível sair. Tente de novo.");
    } finally {
      setSaindo(false);
    }
  }

  switch (estado.tela) {
    case "conferindo":
      return <p>Conferindo o acesso…</p>;
    case "login":
      return <Login aviso={estado.aviso} aoEntrar={entrar} />;
    case "indisponivel":
      return (
        <>
          <p role="alert">Não foi possível conferir o seu acesso.</p>
          <button type="button" onClick={() => void conferir()}>
            Tentar de novo
          </button>
        </>
      );
    case "dentro":
      return (
        <>
          <p>
            <button type="button" disabled={saindo} onClick={() => void sair()}>
              Sair
            </button>
          </p>
          <p role="alert">{aviso}</p>
          <Agenda perfil={estado.perfil} />
        </>
      );
  }
}
