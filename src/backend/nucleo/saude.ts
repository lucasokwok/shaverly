export type Saude =
  | { status: "ok"; banco: "conectado" }
  | { status: "degradado"; banco: "indisponivel" };

export function avaliarSaude(fatos: { bancoRespondeu: boolean }): Saude {
  return fatos.bancoRespondeu
    ? { status: "ok", banco: "conectado" }
    : { status: "degradado", banco: "indisponivel" };
}
