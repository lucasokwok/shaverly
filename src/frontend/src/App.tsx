import { useEffect, useState } from "react";
import { Agenda } from "./Agenda.js";
import { consultarSituacao, type SituacaoDoSistema } from "./saude.js";

const mensagens: Record<SituacaoDoSistema, string> = {
  verificando: "Verificando o sistema…",
  "no-ar": "Sistema no ar.",
  "sem-banco": "Banco de dados indisponível.",
  "sem-servidor": "Não foi possível falar com o servidor.",
};

export function App() {
  const [situacao, setSituacao] = useState<SituacaoDoSistema>("verificando");

  useEffect(() => {
    void consultarSituacao().then(setSituacao);
  }, []);

  return (
    <main>
      <h1>Shaverly</h1>
      <p role="status">{mensagens[situacao]}</p>
      <Agenda />
    </main>
  );
}
