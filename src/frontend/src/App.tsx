import { useEffect, useState } from "react";
import { Equipe } from "./Equipe.js";
import { consultarSituacao, type SituacaoDoSistema } from "./saude.js";
import { criarSessao, type Sessao } from "./sessao.js";

const mensagens: Record<SituacaoDoSistema, string> = {
  verificando: "Verificando o sistema…",
  "no-ar": "Sistema no ar.",
  "sem-banco": "Banco de dados indisponível.",
  "sem-servidor": "Não foi possível falar com o servidor.",
};

const sessaoDoSistema = criarSessao();

export function App({ sessao = sessaoDoSistema }: { sessao?: Sessao }) {
  const [situacao, setSituacao] = useState<SituacaoDoSistema>("verificando");

  useEffect(() => {
    void consultarSituacao().then(setSituacao);
  }, []);

  return (
    <main>
      <h1>Shaverly</h1>
      <p role="status">{mensagens[situacao]}</p>
      <Equipe sessao={sessao} />
    </main>
  );
}
