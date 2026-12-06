import { useCallback, useEffect, useState } from "react";
import { AgendaDoDia } from "./AgendaDoDia.js";
import { buscarCatalogo, type Catalogo, type Perfil } from "./api.js";
import { Assinantes } from "./Assinantes.js";
import { Barbeiros } from "./Barbeiros.js";
import { Dashboard } from "./Dashboard.js";
import { Financeiro } from "./Financeiro.js";
import { Historico } from "./Historico.js";
import { NovoAgendamento } from "./NovoAgendamento.js";
import { Planos } from "./Planos.js";
import { ProximosDias } from "./ProximosDias.js";
import { SemPreferencia } from "./SemPreferencia.js";
import { Servicos } from "./Servicos.js";

export function Agenda({ perfil = "dono" }: { perfil?: Perfil }) {
  // O barbeiro nao agenda nem consulta o historico (RD-018). O servidor tambem recusa.
  const doBalcao = perfil !== "barbeiro";
  const [catalogo, setCatalogo] = useState<Catalogo>({ dias: [], servicos: [], equipe: [] });
  const [falhou, setFalhou] = useState(false);
  // Cresce a cada gravacao, para a agenda e os horarios livres serem consultados de novo.
  const [versao, setVersao] = useState(0);
  const atualizar = useCallback(() => setVersao((n) => n + 1), []);
  // Cresce quando o dono muda um servico.
  const [versaoDoCatalogo, setVersaoDoCatalogo] = useState(0);
  // Cresce quando o dono muda um barbeiro: as listas que os mostram recomecam.
  const [versaoDaEquipe, setVersaoDaEquipe] = useState(0);
  const mudouAEquipe = () => {
    setVersaoDaEquipe((n) => n + 1);
    setVersaoDoCatalogo((n) => n + 1);
  };

  useEffect(() => {
    if (doBalcao) buscarCatalogo().then(setCatalogo, () => setFalhou(true));
  }, [doBalcao, versaoDoCatalogo]);

  return (
    <>
      {falhou && <p role="alert">Não foi possível carregar a agenda. Recarregue a página.</p>}
      {doBalcao && (
        <NovoAgendamento catalogo={catalogo} versao={versao} aoSalvar={atualizar} />
      )}
      {perfil === "barbeiro" && <ProximosDias versao={versao} />}
      <AgendaDoDia versao={versao + versaoDoCatalogo} aoAlterar={atualizar} />
      {doBalcao && <Historico />}
      {/* A subconta nao ve comissoes (RF-064). O servidor tambem recusa. */}
      {perfil !== "subconta" && <Dashboard atualizacao={versao + versaoDoCatalogo} />}
      {/* Somente o dono (RD-024 a RD-026). O servidor tambem recusa. */}
      {perfil === "dono" && <Financeiro atualizacao={versao + versaoDoCatalogo} />}
      {perfil === "dono" && <Barbeiros aoMudar={mudouAEquipe} />}
      {perfil === "dono" && (
        <Servicos key={`servicos ${versaoDaEquipe}`} aoMudar={() => setVersaoDoCatalogo((n) => n + 1)} />
      )}
      {perfil === "dono" && (
        // O destaque novo aparece na escolha do balcao.
        <SemPreferencia
          key={`sem preferencia ${versaoDaEquipe}`}
          aoMudar={() => setVersaoDoCatalogo((n) => n + 1)}
        />
      )}
      {/* Somente o dono gere os planos (RF-078). O servidor tambem recusa. */}
      {perfil === "dono" && <Planos servicos={catalogo.servicos} />}
      {perfil === "dono" && <Assinantes />}
    </>
  );
}
