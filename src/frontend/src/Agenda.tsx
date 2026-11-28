import { useCallback, useEffect, useState } from "react";
import { AgendaDoDia } from "./AgendaDoDia.js";
import { buscarCatalogo, type Catalogo } from "./api.js";
import { Historico } from "./Historico.js";
import { NovoAgendamento } from "./NovoAgendamento.js";

export function Agenda() {
  const [catalogo, setCatalogo] = useState<Catalogo>({ dias: [], servicos: [] });
  const [falhou, setFalhou] = useState(false);
  // Cresce a cada gravacao, para a agenda e os horarios livres serem consultados de novo.
  const [versao, setVersao] = useState(0);
  const atualizar = useCallback(() => setVersao((n) => n + 1), []);

  useEffect(() => {
    buscarCatalogo().then(setCatalogo, () => setFalhou(true));
  }, []);

  return (
    <>
      {falhou && <p role="alert">Não foi possível carregar a agenda. Recarregue a página.</p>}
      <NovoAgendamento catalogo={catalogo} versao={versao} aoSalvar={atualizar} />
      <AgendaDoDia versao={versao} aoAlterar={atualizar} />
      <Historico />
    </>
  );
}
