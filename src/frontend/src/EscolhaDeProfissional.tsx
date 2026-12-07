import type { Catalogo } from "./api.js";
import { SEM_PREFERENCIA } from "./textos.js";

// A escolha do profissional pela foto e o primeiro nome, com o sem preferencia primeiro e
// nada marcado (RD-026).
export function EscolhaDeProfissional({
  profissionais,
  equipe,
  escolhido,
  aoEscolher,
}: {
  // Quem realiza o servico escolhido.
  profissionais: { id: string; nome: string }[];
  equipe: Catalogo["equipe"];
  escolhido: string;
  aoEscolher: (id: string) => void;
}) {
  const opcao = (id: string) => (
    <input
      type="radio"
      name="profissional"
      required
      value={id}
      checked={escolhido === id}
      onChange={() => aoEscolher(id)}
    />
  );
  return (
    <fieldset className="escolhas">
      <legend>Profissional</legend>
      {profissionais.length === 0 && <p className="nota">Escolha o serviço.</p>}
      <div className="opcoes">
        {profissionais.length > 0 && (
          <label className="opcao">
            {opcao(SEM_PREFERENCIA)}
            <span className="avatar grande" aria-hidden="true">
              ?
            </span>{" "}
            Sem preferência
          </label>
        )}
        {profissionais.map((p) => {
          const barbeiro = equipe.find((b) => b.id === p.id);
          const rotulo = barbeiro?.rotulo ?? p.nome;
          return (
            <label key={p.id} className="opcao">
              {opcao(p.id)}
              {barbeiro?.foto ? (
                <img className="avatar grande" src={barbeiro.foto} alt="" />
              ) : (
                <span className="avatar grande" aria-hidden="true">
                  {Array.from(rotulo)[0]!.toUpperCase()}
                </span>
              )}{" "}
              {rotulo}
              {barbeiro?.destaque && (
                <>
                  {" "}
                  <span className="destaque" role="img" aria-label="Destaque">
                    ★
                  </span>
                </>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
