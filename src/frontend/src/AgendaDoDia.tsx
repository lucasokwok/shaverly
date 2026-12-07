import { AlternadorDeVisao } from "./AlternadorDeVisao.js";
import { CampoDeData } from "./CampoDeData.js";
import { useEffect, useState, type ReactNode } from "react";
import { alterarSituacao, buscarAgenda, explicar, type AgendaDeUmDia } from "./api.js";
import { CartaoDeAgendamento, PeloPlano } from "./CartaoDeAgendamento.js";
import { FiltroDeBarbeiro } from "./FiltroDeBarbeiro.js";
import { GradeDeHorarios } from "./GradeDeHorarios.js";
import { PainelDoAgendamento } from "./PainelDoAgendamento.js";
import { atendido, hora, rotuloDaMudanca, situacaoLida } from "./textos.js";

// Concluir e a acao principal; as que desfazem sao secundarias (decisao 14).
const tomDaMudanca = {
  agendado: undefined,
  concluido: "principal",
  falta: "destrutivo",
  cancelado: "destrutivo",
};

const intervaloDeAtualizacao = 30_000;

export function AgendaDoDia({
  versao,
  aoAlterar,
  acao,
  barbeiros,
  children,
}: {
  versao: number;
  aoAlterar: () => void;
  // Quem pode ser filtrado; o barbeiro nao recebe a lista, pois ja ve so os proprios.
  barbeiros?: string[];
  // O botao ao lado do dia, e o que ele abre acima da lista.
  acao?: ReactNode;
  children?: ReactNode;
}) {
  // Vazio ate a pessoa escolher: o servidor decide qual dia e hoje.
  const [escolhido, setEscolhido] = useState("");
  const [agenda, setAgenda] = useState<AgendaDeUmDia | null>(null);
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);
  // O agendamento cujo cancelamento aguarda confirmacao.
  const [aCancelar, setACancelar] = useState("");
  const [barbeiro, setBarbeiro] = useState("");
  // A grade e para quem ve a barbearia inteira (RD-028); o padrao e a lista.
  const [visao, setVisao] = useState<"lista" | "grade">("lista");
  const [selecionado, setSelecionado] = useState("");

  useEffect(() => {
    let atual = true;
    buscarAgenda(escolhido).then(
      (resposta) => atual && setAgenda(resposta),
      (erro) => atual && setAviso(explicar(erro)),
    );
    return () => {
      atual = false;
    };
  }, [escolhido, versao]);

  // Mostra o que outras pessoas agendaram ou cancelaram (#242). Em segundo plano nao consulta;
  // ao voltar, consulta na hora. A falha nao apaga a lista nem avisa: a proxima tentativa vem
  // no intervalo seguinte.
  useEffect(() => {
    let atual = true;
    const reconsultar = () => {
      if (document.visibilityState !== "visible") return;
      buscarAgenda(escolhido).then(
        (resposta) => atual && setAgenda(resposta),
        () => {},
      );
    };
    const relogio = setInterval(reconsultar, intervaloDeAtualizacao);
    document.addEventListener("visibilitychange", reconsultar);
    return () => {
      atual = false;
      clearInterval(relogio);
      document.removeEventListener("visibilitychange", reconsultar);
    };
  }, [escolhido]);

  const dia = escolhido || (agenda?.data ?? "");
  // A lista de outro dia nao aparece enquanto a nova carrega.
  const doDia = agenda?.data === dia ? agenda.agendamentos : null;
  const agendamentos = barbeiro ? (doDia?.filter((a) => a.profissional === barbeiro) ?? null) : doDia;

  async function alterar(id: string, situacao: string) {
    setACancelar("");
    setAviso("");
    setOcupado(true);
    try {
      await alterarSituacao(id, situacao);
    } catch (erro) {
      setAviso(explicar(erro));
    } finally {
      setOcupado(false);
      // Mesmo recusada, a mudanca indica que a lista pode estar desatualizada.
      aoAlterar();
    }
  }

  const cartao = (a: AgendaDeUmDia["agendamentos"][number]) => (
    <CartaoDeAgendamento
      key={a.id}
      quando={hora(a.inicio, a.fuso)}
      titulo={atendido(a)}
      detalhe={
        <>
          {a.servico} · {a.peloPlano && <><PeloPlano /> · </>}
          {a.naoPago && "não pago · "}
          {a.profissional} · {a.telefone ?? "sem telefone"}
        </>
      }
      situacao={a.situacao}
      selo={a.canceladoPor === "cliente" ? "Cancelado pelo cliente" : situacaoLida(a)}
    >
      {aCancelar === a.id ? (
        <div className="confirmacao">
          <strong>Cancelar este agendamento?</strong>
          <div className="acoes">
            <button
              type="button"
              className="destrutivo confirmar"
              disabled={ocupado}
              onClick={() => void alterar(a.id, "cancelado")}
            >
              Confirmar cancelamento
            </button>
            <button type="button" onClick={() => setACancelar("")}>
              Voltar
            </button>
          </div>
        </div>
      ) : (
        a.mudancas.length > 0 && (
          <div className="acoes">
            {a.mudancas.map((nova) => (
              <button
                key={nova}
                type="button"
                className={tomDaMudanca[nova]}
                disabled={ocupado}
                onClick={() =>
                  nova === "cancelado" ? setACancelar(a.id) : void alterar(a.id, nova)
                }
              >
                {rotuloDaMudanca(a.situacao, nova)}
              </button>
            ))}
          </div>
        )
      )}
    </CartaoDeAgendamento>
  );

  // Quem nao esta na lista de barbeiros, mas tem atendimento no dia, entra pelo nome.
  const nomesDaGrade = barbeiro
    ? [barbeiro]
    : [...new Set([...(barbeiros ?? []), ...(agendamentos ?? []).map((a) => a.profissional)])];
  const colunasDaGrade = nomesDaGrade
    .sort((a, b) => a.localeCompare(b, "pt-BR"))
    .map((nome) => ({ chave: nome, rotulo: nome }));
  const emGrade = visao === "grade" && barbeiros !== undefined;
  const marcado = agendamentos?.find((a) => a.id === selecionado);

  return (
    <section aria-label="Agenda">
      <div className="barra">
        <p>
          <label htmlFor="dia-da-agenda">Dia da agenda</label>{" "}
          <CampoDeData
            id="dia-da-agenda"
            valor={dia}
            aoMudar={(novo) => {
              setAviso("");
              setACancelar("");
              setEscolhido(novo);
            }}
          />
        </p>
        <FiltroDeBarbeiro barbeiros={barbeiros} valor={barbeiro} aoMudar={setBarbeiro} />
        {barbeiros && <AlternadorDeVisao nome="visao-da-agenda" valor={visao} aoMudar={setVisao} />}
        {acao}
      </div>
      {children}
      <p role="status" className="erro">
        {aviso}
      </p>
      {agendamentos?.length === 0 && (
        <p className="estado">
          {doDia?.length ? "Nenhum agendamento deste barbeiro neste dia." : "Nenhum agendamento neste dia."}
        </p>
      )}
      {emGrade && agendamentos && (
        <>
          <GradeDeHorarios
            rotulo="Grade da agenda"
            agendamentos={agendamentos}
            colunas={colunasDaGrade}
            colunaDe={(a) => a.profissional}
            selecionado={selecionado}
            aoSelecionar={setSelecionado}
          />
          {marcado && (
            <PainelDoAgendamento aoFechar={() => setSelecionado("")}>{cartao(marcado)}</PainelDoAgendamento>
          )}
        </>
      )}
      {!emGrade && <ul className="lista">{agendamentos?.map(cartao)}</ul>}
    </section>
  );
}
