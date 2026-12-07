// Lista ou Grade (RD-028); o padrao de quem usa e a lista.
export function AlternadorDeVisao({
  nome,
  valor,
  aoMudar,
}: {
  nome: string;
  valor: "lista" | "grade";
  aoMudar: (visao: "lista" | "grade") => void;
}) {
  return (
    <fieldset className="alternador">
      <legend>Visão</legend>
      {(["lista", "grade"] as const).map((v) => (
        <label key={v} className="opcao">
          <input type="radio" name={nome} checked={valor === v} onChange={() => aoMudar(v)} />
          {v === "lista" ? "Lista" : "Grade"}
        </label>
      ))}
    </fieldset>
  );
}
