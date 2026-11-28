import { useCallback, useEffect, useState } from "react";
import { buscarAgenda, buscarCatalogo, type Agendamento, type Catalogo } from "./api.js";
import { NovoAgendamento } from "./NovoAgendamento.js";

function quando({ inicio, fuso }: Agendamento) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: fuso,
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(inicio));
}

export function Agenda() {
  const [catalogo, setCatalogo] = useState<Catalogo>({ dias: [], servicos: [] });
  const [agendamentos, setAgendamentos] = useState<Agendamento[] | null>(null);
  const [falhou, setFalhou] = useState(false);

  const carregarAgenda = useCallback(() => {
    buscarAgenda().then(setAgendamentos, () => setFalhou(true));
  }, []);

  useEffect(() => {
    buscarCatalogo().then(setCatalogo, () => setFalhou(true));
    carregarAgenda();
  }, [carregarAgenda]);

  return (
    <>
      {falhou && <p role="alert">Não foi possível carregar a agenda. Recarregue a página.</p>}
      <NovoAgendamento catalogo={catalogo} aoSalvar={carregarAgenda} />
      <section>
        <h2>Próximos agendamentos</h2>
        {agendamentos?.length === 0 && <p>Nenhum agendamento futuro.</p>}
        <ul>
          {agendamentos?.map((a) => (
            <li key={a.id}>
              {quando(a)} · {a.atendido}
              {a.responsavel && ` (dependente de ${a.responsavel})`} · {a.servico} ·{" "}
              {a.profissional}
              {!a.telefone && " · sem telefone"}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
