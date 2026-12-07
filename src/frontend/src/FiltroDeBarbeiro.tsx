// "Barbeiro: Todos" (RD-028). Com menos de dois barbeiros nao ha o que filtrar.
export function FiltroDeBarbeiro({
  barbeiros = [],
  valor,
  aoMudar,
}: {
  barbeiros?: string[];
  valor: string;
  aoMudar: (barbeiro: string) => void;
}) {
  if (barbeiros.length < 2) return null;
  return (
    <p>
      <label htmlFor="filtro-de-barbeiro">Barbeiro</label>{" "}
      <select id="filtro-de-barbeiro" value={valor} onChange={(e) => aoMudar(e.target.value)}>
        <option value="">Todos</option>
        {barbeiros.map((nome) => (
          <option key={nome} value={nome}>
            {nome}
          </option>
        ))}
      </select>
    </p>
  );
}
