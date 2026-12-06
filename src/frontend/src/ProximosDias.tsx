import { useEffect, useState } from "react";
import { buscarAgendaDaSemana, buscarDesempenho, explicar, type AgendaDaSemana } from "./api.js";
import { CartaoDeAgendamento, PeloPlano } from "./CartaoDeAgendamento.js";
import { atendido, diaPorExtenso, hora, moeda } from "./textos.js";

// Os horarios marcados do barbeiro de hoje aos 6 dias seguintes, e a comissao dos
// concluidos no mes (RD-026). O servidor limita os dois aos proprios atendimentos.
export function ProximosDias({ versao = 0 }: { versao?: number }) {
  const [dias, setDias] = useState<AgendaDaSemana["dias"]>([]);
  const [comissao, setComissao] = useState<number | null>(null);
  const [falha, setFalha] = useState("");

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
      {dias.map((dia) => (
        <div key={dia.data}>
          <h3>{diaPorExtenso(dia.data)}</h3>
          {dia.agendamentos.length === 0 ? (
            <p className="nota">Nenhum agendamento</p>
          ) : (
            <ul className="lista">
              {dia.agendamentos.map((a) => (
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
              ))}
            </ul>
          )}
        </div>
      ))}
    </section>
  );
}
