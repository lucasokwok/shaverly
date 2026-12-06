import { useEffect, useState } from "react";
import { Equipe } from "./Equipe.js";
import { consultarSituacao, type SituacaoDoSistema } from "./saude.js";
import { criarSessao, type Sessao } from "./sessao.js";

const mensagens: Record<SituacaoDoSistema, string> = {
  // So o problema aparece (decisao 9 de docs/design/sistema.md).
  verificando: "",
  "no-ar": "",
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
      <p role="status" className="faixa">
        {mensagens[situacao]}
      </p>
      <Equipe sessao={sessao} />
    </main>
  );
}
