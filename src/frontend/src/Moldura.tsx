import type { ReactNode } from "react";

export const Logo = () => (
  <img className="logo" src="/logo.svg" width={2000} height={460} alt="Shaverly" />
);

// As telas de antes do login: a logo, o formulario num cartao e o slogan.
export function Entrada({ children }: { children: ReactNode }) {
  return (
    <div className="entrada">
      <Logo />
      <div className="cartao">{children}</div>
      <p className="slogan">Seu negócio no ritmo certo.</p>
    </div>
  );
}
