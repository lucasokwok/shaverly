import { useEffect, useState } from "react";
import {
  buscarMeusAgendamentos,
  cancelarComoCliente,
  explicar,
  type AgendamentoDoCliente,
} from "./api.js";
import { quando, situacaoLida, valor } from "./textos.js";

type Listas = Awaited<ReturnType<typeof buscarMeusAgendamentos>>;
type Proximo = Listas["proximos"][number];

// Proximos e historico do cliente na barbearia escolhida (RF-053, RF-057; issue #72).
// Quem usa este componente troca a key para recarregar as listas.
export function MeusAgendamentos({
  barbeariaId,
  aoCancelar,
}: {
  barbeariaId: string;
  // Avisa que um cancelamento pode ter devolvido uma cota.
  aoCancelar?: () => void;
}) {
  const [listas, setListas] = useState<Listas | null>(null);
  const [falha, setFalha] = useState("");
  // Cada cancelamento recarrega as listas.
  const [versao, setVersao] = useState(0);
  // O agendamento cujo cancelamento aguarda confirmacao.
  const [aCancelar, setACancelar] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [recusa, setRecusa] = useState("");

  useEffect(() => {
    buscarMeusAgendamentos(barbeariaId).then(setListas, (erro) => setFalha(explicar(erro)));
  }, [barbeariaId, versao]);

  async function cancelar(id: string) {
    setRecusa("");
    setOcupado(true);
    try {
      await cancelarComoCliente(barbeariaId, id);
    } catch (erro) {
      setRecusa(explicar(erro));
    } finally {
      setACancelar("");
      setOcupado(false);
      // Mesmo recusado, o pedido indica que a lista pode estar desatualizada.
      setVersao((v) => v + 1);
      aoCancelar?.();
    }
  }

  if (falha) return <p role="alert">{falha}</p>;
  if (!listas) return null;
  if (listas.proximos.length === 0 && listas.historico.length === 0) {
    return <p>Você ainda não tem agendamentos nesta barbearia.</p>;
  }
  return (
    <>
      <h4>Próximos agendamentos</h4>
      {recusa && <p role="alert">{recusa}</p>}
      {listas.proximos.length === 0 && <p>Nenhum.</p>}
      <ul>
        {listas.proximos.map((a) => (
          <li key={a.id}>
            <Item agendamento={a} />{" "}
            {a.pagarAte && (
              <strong>
                Pagamento não confirmado: será cancelado se não for confirmado até{" "}
                {quando({ inicio: a.pagarAte, fuso: a.fuso })}.{" "}
              </strong>
            )}
            {aCancelar === a.id ? (
              <>
                <strong>{pergunta(a)}</strong>{" "}
                <button type="button" disabled={ocupado} onClick={() => void cancelar(a.id)}>
                  Sim, cancelar
                </button>{" "}
                <button type="button" onClick={() => setACancelar("")}>
                  Não
                </button>
              </>
            ) : (
              a.podeCancelar && (
                <button type="button" disabled={ocupado} onClick={() => setACancelar(a.id)}>
                  Cancelar
                </button>
              )
            )}
          </li>
        ))}
      </ul>
      <h4>Histórico</h4>
      {listas.historico.length === 0 && <p>Nenhum.</p>}
      <ul>
        {listas.historico.map((a) => (
          <li key={a.id}>
            <Item agendamento={a} />
          </li>
        ))}
      </ul>
    </>
  );
}

function Item({ agendamento: a }: { agendamento: AgendamentoDoCliente }) {
  return (
    <>
      {quando(a)} · {a.servico} com {a.profissional} · {valor(a)} ·{" "}
      {situacaoLida(a)}
      {a.dependente && ` · Para ${a.dependente}`}
    </>
  );
}

// Ex.: "Cancelar Corte com Rafael, terça-feira, 01/12, às 10:00? ...", no fuso da barbearia.
function pergunta({ servico, profissional, inicio, fuso }: Proximo) {
  const momento = new Date(inicio);
  const dia = new Intl.DateTimeFormat("pt-BR", {
    timeZone: fuso,
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
  }).format(momento);
  const hora = new Intl.DateTimeFormat("pt-BR", {
    timeZone: fuso,
    hour: "2-digit",
    minute: "2-digit",
  }).format(momento);
  return (
    `Cancelar ${servico} com ${profissional}, ${dia}, às ${hora}? ` +
    "Depois de cancelado, só a barbearia pode desfazer."
  );
}
