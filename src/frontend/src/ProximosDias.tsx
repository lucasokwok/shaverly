import { useEffect, useState } from "react";
import { buscarAgendaDaSemana, buscarDesempenho, explicar, type AgendaDaSemana } from "./api.js";
import { AlternadorDeVisao } from "./AlternadorDeVisao.js";
import { CartaoDeAgendamento, PeloPlano } from "./CartaoDeAgendamento.js";
import { paraTexto } from "./data.js";
import { GradeDeHorarios } from "./GradeDeHorarios.js";
import { PainelDoAgendamento } from "./PainelDoAgendamento.js";
import { atendido, diaPorExtenso, hora, moeda } from "./textos.js";

// Os horarios marcados do barbeiro de hoje aos 6 dias seguintes, e a comissao dos
// concluidos no mes (RD-026). O servidor limita os dois aos proprios atendimentos.
export function ProximosDias({ versao = 0 }: { versao?: number }) {
  const [dias, setDias] = useState<AgendaDaSemana["dias"]>([]);
  const [comissao, setComissao] = useState<number | null>(null);
  const [falha, setFalha] = useState("");
  // O padrao e a lista; a grade tem uma coluna por dia (RD-028).
  const [visao, setVisao] = useState<"lista" | "grade">("lista");
  const [selecionado, setSelecionado] = useState("");

  useEffect(() => {
    let atual = true;
    setFalha("");
    Promise.all([buscarAgendaDaSemana(), buscarDesempenho("periodo=mes")]).then(
      ([semana, desempenho]) => {
        if (!atual) return;
        setDias(semana.dias);
        setComissao(desempenho.total.comissaoCentavos);
      },
      (erro) => {
        if (!atual) return;
        // O que ficou da consulta anterior pode estar desatualizado.
        setDias([]);
        setComissao(null);
        setFalha(explicar(erro));
      },
    );
    return () => {
      atual = false;
    };
  }, [versao]);

  const cartao = (a: AgendaDaSemana["dias"][number]["agendamentos"][number]) => (
    <CartaoDeAgendamento
      key={a.id}
      quando={hora(a.inicio, a.fuso)}
      titulo={atendido(a)}
      detalhe={
        <>
          {a.servico} · {a.peloPlano && <><PeloPlano /> · </>}
          {a.naoPago && "não pago · "}
          {a.telefone ?? "sem telefone"}
        </>
      }
    />
  );

  const todos = dias.flatMap((d) => d.agendamentos.map((a) => ({ ...a, dia: d.data })));
  const diaDaSemana = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "short" });
  const colunas = dias.map((d) => ({
    chave: d.data,
    rotulo: `${diaDaSemana.format(new Date(d.data))} ${paraTexto(d.data).slice(0, 5)}`,
  }));
  const marcado = todos.find((a) => a.id === selecionado);

  return (
    <section aria-label="Próximos 7 dias">
      {falha && <p role="alert">{falha}</p>}
      {comissao !== null && (
        <dl className="indicadores">
          <div className="indicador principal">
            <dt>Comissão a receber no mês atual</dt>
            <dd>{moeda.format(comissao / 100)}</dd>
          </div>
        </dl>
      )}
      {dias.length > 0 && <AlternadorDeVisao nome="visao-da-semana" valor={visao} aoMudar={setVisao} />}
      {visao === "grade" && dias.length > 0 && (
        <>
          {todos.length === 0 && <p className="nota">Nenhum agendamento nos próximos 7 dias.</p>}
          <GradeDeHorarios
            rotulo="Grade dos próximos 7 dias"
            agendamentos={todos}
            colunas={colunas}
            colunaDe={(a) => a.dia}
            selecionado={selecionado}
            aoSelecionar={setSelecionado}
          />
          {marcado && (
            <PainelDoAgendamento aoFechar={() => setSelecionado("")}>{cartao(marcado)}</PainelDoAgendamento>
          )}
        </>
      )}
      {visao === "lista" && dias.map((dia) => (
        <div key={dia.data}>
          <h3>{diaPorExtenso(dia.data)}</h3>
          {dia.agendamentos.length === 0 ? (
            <p className="nota">Nenhum agendamento</p>
          ) : (
            <ul className="lista">
              {dia.agendamentos.map(cartao)}
            </ul>
          )}
        </div>
      ))}
    </section>
  );
}
