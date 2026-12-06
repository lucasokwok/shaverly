import { useState, type FormEvent } from "react";
import { mensagens } from "./api.js";
import { telefoneValido } from "./CriarConta.js";

// Nome e telefone da conta que ficou sem eles, antes de qualquer outra tela (RF-072).
export function CompletarDados({
  aviso,
  aoSalvar,
}: {
  aviso: string;
  aoSalvar: (dados: { nome: string; telefone: string }) => Promise<void>;
}) {
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (!telefoneValido(telefone)) return setErro(mensagens["telefone-invalido"]!);
    setErro("");
    setOcupado(true);
    await aoSalvar({ nome: nome.trim(), telefone });
    setOcupado(false);
  }

  return (
    <section>
      <h1>Complete seu cadastro</h1>
      <p className="nota">Para agendar, informe seu nome e telefone.</p>
      <form onSubmit={(e) => void enviar(e)}>
        <p>
          <label htmlFor="completar-nome">Nome completo</label>{" "}
          <input
            id="completar-nome"
            autoComplete="name"
            required
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
        </p>
        <p>
          <label htmlFor="completar-telefone">Telefone</label>{" "}
          <input
            id="completar-telefone"
            type="tel"
            autoComplete="tel"
            required
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
          />
        </p>
        <button disabled={ocupado}>Salvar</button>
      </form>
      <p role="alert">{erro || aviso}</p>
    </section>
  );
}
