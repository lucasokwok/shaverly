import type { ReactNode } from "react";

// O cartao do agendamento acionado na grade, num painel que flutua sobre a tela: nada em formato
// de lista fica abaixo da grade (#282).
export function PainelDoAgendamento({ aoFechar, children }: { aoFechar: () => void; children: ReactNode }) {
  return (
    <div role="dialog" aria-label="Agendamento selecionado" className="painel-do-agendamento">
      <ul className="lista">{children}</ul>
      <button type="button" onClick={aoFechar}>
        Fechar
      </button>
    </div>
  );
}
