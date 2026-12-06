import type { ReactNode } from "react";

// A tabela larga rola dentro da propria caixa. Recebe o foco para rolar tambem pelo teclado.
export const Rolagem = ({ rotulo, children }: { rotulo: string; children: ReactNode }) => (
  <div className="rolagem" role="region" aria-label={rotulo} tabIndex={0}>
    {children}
  </div>
);
