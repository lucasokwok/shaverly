import { useCallback, useEffect, useState, type ReactNode } from "react";
import { AgendaDoDia } from "./AgendaDoDia.js";
import { buscarCatalogo, type Catalogo, type Perfil } from "./api.js";
import { Assinantes } from "./Assinantes.js";
import { Barbeiros } from "./Barbeiros.js";
import { ContaDoBalcao } from "./ContaDoBalcao.js";
import { Dashboard } from "./Dashboard.js";
import { Financeiro } from "./Financeiro.js";
import { Historico } from "./Historico.js";
import { Moldura, type Item } from "./Moldura.js";
import { NovoAgendamento } from "./NovoAgendamento.js";
import { Planos } from "./Planos.js";
import { ProximosDias } from "./ProximosDias.js";
import { SemPreferencia } from "./SemPreferencia.js";
import { Servicos } from "./Servicos.js";

const agenda: Item = { nome: "Agenda" };
const historico: Item = { nome: "Histórico", titulo: "Histórico do cliente" };

// As secoes de cada perfil (decisoes 29 e 30 de docs/design/sistema.md; Financeiro, RD-025).
const menus: Record<Perfil, Item[]> = {
  dono: [
    agenda,
    historico,
    ...["Dashboard", "Financeiro", "Barbeiros", "Serviços", "Planos", "Preferências"].map((nome) => ({ nome })),
  ],
  subconta: [agenda, historico],
  barbeiro: [agenda, { nome: "Próximos 7 dias" }, { nome: "Dashboard" }],
};

export function Agenda({
  perfil = "dono",
  barbearia,
  sair,
}: {
  perfil?: Perfil;
  barbearia?: string;
  sair?: ReactNode;
}) {
  const [aberta, setAberta] = useState(agenda.nome);
  const itens = menus[perfil];
  const atual = itens.find((i) => i.nome === aberta) ?? agenda;
  // O barbeiro nao agenda nem consulta o historico (RD-018). O servidor tambem recusa.
  const doBalcao = perfil !== "barbeiro";
  const [catalogo, setCatalogo] = useState<Catalogo>({ dias: [], servicos: [], equipe: [] });
  const [falhou, setFalhou] = useState(false);
  // Cresce a cada gravacao, para a agenda e os horarios livres serem consultados de novo.
  const [versao, setVersao] = useState(0);
  const atualizar = useCallback(() => setVersao((n) => n + 1), []);
  const [agendando, setAgendando] = useState(false);
  const [salvo, setSalvo] = useState("");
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

  // Os barbeiros que o balcao e o dono podem filtrar, pelo nome completo como a agenda os mostra.
  const barbeiros = [
    ...new Set(catalogo.servicos.flatMap((s) => s.profissionais.map((p) => p.nome))),
  ].sort((a, b) => a.localeCompare(b, "pt-BR"));

  // Todas continuam montadas: trocar de secao nao perde o digitado nem refaz consultas.
  const secao = (nome: string, conteudo: ReactNode) => (
    <div hidden={nome !== atual.nome}>{conteudo}</div>
  );

  return (
    <Moldura
      itens={itens}
      atual={atual}
      legenda={barbearia}
      rodape="Seu dia, organizado."
      aoIr={setAberta}
      movel={!doBalcao}
      sair={sair}
    >
      {falhou && <p role="alert">Não foi possível carregar a agenda. Recarregue a página.</p>}
      {secao(
        "Agenda",
        <AgendaDoDia
          versao={versao + versaoDoCatalogo}
          aoAlterar={atualizar}
          barbeiros={doBalcao ? barbeiros : undefined}
          acao={
            doBalcao && (
              <button
                type="button"
                className="principal"
                onClick={() => {
                  setSalvo("");
                  setAgendando(true);
                }}
              >
                Novo agendamento
              </button>
            )
          }
        >
          {agendando && (
            <NovoAgendamento
              catalogo={catalogo}
              versao={versao}
              aoFechar={() => setAgendando(false)}
              aoSalvar={(confirmacao) => {
                setAgendando(false);
                setSalvo(confirmacao);
                atualizar();
              }}
            />
          )}
          <p role="status" className="sucesso">
            {salvo}
          </p>
        </AgendaDoDia>,
      )}
      {perfil === "barbeiro" && secao("Próximos 7 dias", <ProximosDias versao={versao} />)}
      {doBalcao && secao("Histórico", <Historico barbeiros={barbeiros} />)}
      {/* A subconta nao ve comissoes (RF-064). O servidor tambem recusa. */}
      {perfil !== "subconta" &&
        secao(
          "Dashboard",
          <Dashboard atualizacao={versao + versaoDoCatalogo} individual={!doBalcao} />,
        )}
      {/* Somente o dono (RF-078, RD-024 a RD-026). O servidor tambem recusa. */}
      {perfil === "dono" && (
        <>
          {secao("Financeiro", <Financeiro atualizacao={versao + versaoDoCatalogo} />)}
          {secao(
            "Barbeiros",
            <>
              <Barbeiros aoMudar={mudouAEquipe} />
              {/* O destaque novo aparece na escolha do balcao. */}
              <SemPreferencia
                key={`sem preferencia ${versaoDaEquipe}`}
                aoMudar={() => setVersaoDoCatalogo((n) => n + 1)}
              />
            </>,
          )}
          {secao(
            "Serviços",
            <Servicos
              key={`servicos ${versaoDaEquipe}`}
              aoMudar={() => setVersaoDoCatalogo((n) => n + 1)}
            />,
          )}
          {secao(
            "Planos",
            <>
              <Planos servicos={catalogo.servicos} />
              <Assinantes />
            </>,
          )}
          {secao("Preferências", <ContaDoBalcao />)}
        </>
      )}
    </Moldura>
  );
}
