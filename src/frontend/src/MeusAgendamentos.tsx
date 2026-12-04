import { useEffect, useState } from "react";
import {
  buscarMeusAgendamentos,
  explicar,
  type AgendamentoDoCliente,
} from "./api.js";
import { moeda, quando, situacoes } from "./textos.js";

type Listas = Awaited<ReturnType<typeof buscarMeusAgendamentos>>;

// Proximos e historico do cliente na barbearia escolhida (RF-053, RF-057; issue #72).
// Quem usa este componente troca a key para recarregar as listas.
export function MeusAgendamentos({ barbeariaId }: { barbeariaId: string }) {
  const [listas, setListas] = useState<Listas | null>(null);
  const [falha, setFalha] = useState("");

  useEffect(() => {
    buscarMeusAgendamentos(barbeariaId).then(setListas, (erro) => setFalha(explicar(erro)));
  }, [barbeariaId]);

  if (falha) return <p role="alert">{falha}</p>;
  if (!listas) return null;
  if (listas.proximos.length === 0 && listas.historico.length === 0) {
    return <p>Você ainda não tem agendamentos nesta barbearia.</p>;
  }
  return (
    <>
      <h4>Próximos agendamentos</h4>
      <Lista agendamentos={listas.proximos} />
      <h4>Histórico</h4>
      <Lista agendamentos={listas.historico} />
    </>
  );
}

function Lista({ agendamentos }: { agendamentos: AgendamentoDoCliente[] }) {
  if (agendamentos.length === 0) return <p>Nenhum.</p>;
  return (
    <ul>
      {agendamentos.map((a) => (
        <li key={a.id}>
          {quando(a)} · {a.servico} com {a.profissional} · {moeda.format(a.precoCentavos / 100)}{" "}
          · {situacoes[a.situacao]}
          {a.dependente && ` · Para ${a.dependente}`}
        </li>
      ))}
    </ul>
  );
}
