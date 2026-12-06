import { useState, type FormEvent } from "react";

// O barbeiro convidado cria a conta com o e-mail que a barbearia registrou (RD-026).
export function ConviteDeBarbeiro({
  aviso,
  aoAceitar,
  aoVoltar,
}: {
  aviso: string;
  aoAceitar: (email: string, senha: string) => Promise<void>;
  aoVoltar: () => void;
}) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setOcupado(true);
    await aoAceitar(email.trim(), senha);
    setOcupado(false);
  }

  return (
    <section>
      <h1>Sou barbeiro convidado</h1>
      <form onSubmit={(e) => void enviar(e)}>
        <p>
          <label htmlFor="email-do-convite">E-mail</label>{" "}
          <input
            id="email-do-convite"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </p>
        <p>
          <label htmlFor="senha-do-convite">Senha</label>{" "}
          <input
            id="senha-do-convite"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
        </p>
        <p className="nota">
          Use o e-mail que a barbearia registrou. A senha precisa de pelo menos 8 caracteres.
        </p>
        <button disabled={ocupado}>Criar conta de barbeiro</button>
      </form>
      <p role="alert">{aviso}</p>
      <button type="button" onClick={aoVoltar}>
        Voltar ao login
      </button>
    </section>
  );
}
