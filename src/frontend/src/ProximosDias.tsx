import { useEffect, useState } from "react";
import { buscarAgendaDaSemana, buscarDesempenho, explicar, type AgendaDaSemana } from "./api.js";
import { diaPorExtenso, hora, moeda } from "./textos.js";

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
    <section>
      <h2>Próximos 7 dias</h2>
      {falha && <p role="alert">{falha}</p>}
      {comissao !== null && <p>Comissão a receber no mês atual: {moeda.format(comissao / 100)}</p>}
      {dias.map((dia) => (
        <div key={dia.data}>
          <h3>{diaPorExtenso(dia.data)}</h3>
          {dia.agendamentos.length === 0 ? (
            <p>Nenhum agendamento</p>
          ) : (
            <ul>
              {dia.agendamentos.map((a) => (
                <li key={a.id}>
                  {hora(a.inicio, a.fuso)} · {a.atendido}
                  {a.responsavel && ` (dependente de ${a.responsavel})`} · {a.servico} ·{" "}
                  {a.peloPlano && "pelo plano · "}
                  {a.naoPago && "não pago · "}
                  {a.telefone ?? "sem telefone"}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </section>
  );
}
