import { useState, type FormEvent } from "react";

export function Login({
  aviso,
  aoEntrar,
  aoCriarConta,
  aoSerConvidado,
}: {
  aviso: string;
  aoEntrar: (email: string, senha: string) => Promise<void>;
  aoCriarConta: () => void;
  aoSerConvidado: () => void;
}) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setOcupado(true);
    await aoEntrar(email.trim(), senha);
    setOcupado(false);
  }

  return (
    <section>
      <h1>Entrar</h1>
      <form onSubmit={(e) => void enviar(e)}>
        <p>
          <label htmlFor="email">E-mail</label>{" "}
          <input
            id="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </p>
        <p>
          <label htmlFor="senha">Senha</label>{" "}
          <input
            id="senha"
            type="password"
            autoComplete="current-password"
            required
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
        </p>
        <button disabled={ocupado}>Entrar</button>
      </form>
      <p role="alert">{aviso}</p>
      <button type="button" onClick={aoCriarConta}>
        Criar conta de cliente
      </button>{" "}
      <button type="button" onClick={aoSerConvidado}>
        Sou barbeiro convidado
      </button>{" "}
      <a className="botao principal canto" href="/sobre">
        Conheça o Shaverly
      </a>
    </section>
  );
}
