import { useCallback, useEffect, useState } from "react";
import { buscarAgenda, buscarServicos, type Agendamento, type Servico } from "./api.js";
import { NovoAgendamento } from "./NovoAgendamento.js";

function quando({ inicio, fuso }: Agendamento) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: fuso,
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(inicio));
}

export function Agenda() {
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [agendamentos, setAgendamentos] = useState<Agendamento[] | null>(null);
  const [falhou, setFalhou] = useState(false);

  const carregarAgenda = useCallback(() => {
    buscarAgenda().then(setAgendamentos, () => setFalhou(true));
  }, []);

  useEffect(() => {
    buscarServicos().then(setServicos, () => setFalhou(true));
    carregarAgenda();
  }, [carregarAgenda]);

  return (
    <>
      {falhou && <p role="alert">Não foi possível carregar a agenda. Recarregue a página.</p>}
      <NovoAgendamento servicos={servicos} aoSalvar={carregarAgenda} />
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
