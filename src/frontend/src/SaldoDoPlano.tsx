import { useEffect, useState } from "react";
import { explicar, type Saldo } from "./api.js";

// O que resta no ciclo pago, para o cliente e para o balcao (RF-085).
export function SaldoDoPlano({ saldo }: { saldo: Saldo }) {
  if (!saldo) return null;
  if (saldo.emAtraso) {
    return <p className="atencao">Pagamento em atraso: novos agendamentos saem avulsos.</p>;
  }
  return (
    <div className="saldo">
      <p>
        Saldo do plano {saldo.plano} no ciclo até {new Date(saldo.ate).toLocaleDateString("pt-BR")}:
      </p>
      <ul>
        {saldo.servicos.map((s) => (
          <li key={s.servico}>
            {s.servico}:{" "}
            {[restante("titular", s.titular), restante("dependentes", s.dependentes)]
              .filter(Boolean)
              .join("; ")}
          </li>
        ))}
      </ul>
    </div>
  );
}

// null quando o plano nao inclui o servico para esse grupo.
const restante = (grupo: string, cota: { restantes: number; total: number } | null) =>
  cota && `${grupo}, ${cota.restantes} de ${cota.total} restantes`;

// Busca o saldo ao aparecer. "buscar" deve ser estavel.
export function SaldoBuscado({ buscar }: { buscar: () => Promise<Saldo> }) {
  const [saldo, setSaldo] = useState<Saldo>(null);
  const [falha, setFalha] = useState("");

  useEffect(() => {
    let atual = true;
    buscar().then(
      (resposta) => atual && setSaldo(resposta),
      (erro) => atual && setFalha(explicar(erro)),
    );
    return () => {
      atual = false;
    };
  }, [buscar]);

  if (falha) return <p role="alert">{falha}</p>;
  return <SaldoDoPlano saldo={saldo} />;
}
