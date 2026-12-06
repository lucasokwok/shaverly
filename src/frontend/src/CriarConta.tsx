import { useState, type FormEvent } from "react";
import { mensagens } from "./api.js";

export type DadosDaConta = { nome: string; email: string; telefone: string; senha: string };

// Numero brasileiro com DDD, como no servidor (RF-019).
export const telefoneValido = (telefone: string) => /^\d{10,11}$/.test(telefone.replace(/[\s()-]/g, ""));

// Conta de cliente: nome, e-mail, telefone e senha, todos obrigatorios (RF-071).
export function CriarConta({
  aviso,
  aoCriar,
  aoVoltar,
}: {
  aviso: string;
  aoCriar: (dados: DadosDaConta) => Promise<void>;
  aoVoltar: () => void;
}) {
  const [dados, setDados] = useState<DadosDaConta>({ nome: "", email: "", telefone: "", senha: "" });
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const campo = (chave: keyof DadosDaConta, rotulo: string, tipo: string, preenchimento: string) => (
    <p>
      <label htmlFor={`conta-${chave}`}>{rotulo}</label>{" "}
      <input
        id={`conta-${chave}`}
        type={tipo}
        autoComplete={preenchimento}
        required
        minLength={chave === "senha" ? 8 : undefined}
        value={dados[chave]}
        onChange={(e) => setDados({ ...dados, [chave]: e.target.value })}
      />
    </p>
  );

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    // Conferido antes, para nao criar no login uma conta que o servidor recusaria.
    if (!telefoneValido(dados.telefone)) return setErro(mensagens["telefone-invalido"]!);
    setErro("");
    setOcupado(true);
    await aoCriar({ ...dados, nome: dados.nome.trim(), email: dados.email.trim() });
    setOcupado(false);
  }

  return (
    <section>
      <h1>Criar conta de cliente</h1>
      <form onSubmit={(e) => void enviar(e)}>
        {campo("nome", "Nome completo", "text", "name")}
        {campo("email", "E-mail", "email", "username")}
        {campo("telefone", "Telefone", "tel", "tel")}
        {campo("senha", "Senha", "password", "new-password")}
        <p className="nota">A senha precisa de pelo menos 8 caracteres.</p>
        <button disabled={ocupado}>Criar conta</button>
      </form>
      <p role="alert">{erro || aviso}</p>
      <button type="button" onClick={aoVoltar}>
        Voltar ao login
      </button>
    </section>
  );
}
