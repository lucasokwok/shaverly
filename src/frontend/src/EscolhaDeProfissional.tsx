import type { Catalogo } from "./api.js";
import { SEM_PREFERENCIA } from "./textos.js";

const quadrado = { display: "inline-block", width: 48, height: 48, verticalAlign: "middle" };
const daInicial = { ...quadrado, lineHeight: "48px", textAlign: "center", background: "#ddd" } as const;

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
    <fieldset>
      <legend>Profissional</legend>
      {profissionais.length === 0 ? (
        <p>Escolha o serviço.</p>
      ) : (
        <p>
          <label>
            {opcao(SEM_PREFERENCIA)} Sem preferência
          </label>
        </p>
      )}
      {profissionais.map((p) => {
        const barbeiro = equipe.find((b) => b.id === p.id);
        const rotulo = barbeiro?.rotulo ?? p.nome;
        return (
          <p key={p.id}>
            <label>
              {opcao(p.id)}
              {barbeiro?.foto ? (
                <img src={barbeiro.foto} alt="" style={quadrado} />
              ) : (
                <span aria-hidden="true" style={daInicial}>
                  {Array.from(rotulo)[0]!.toUpperCase()}
                </span>
              )}{" "}
              {rotulo}
              {barbeiro?.destaque && (
                <>
                  {" "}
                  <span role="img" aria-label="Destaque">
                    ★
                  </span>
                </>
              )}
            </label>
          </p>
        );
      })}
    </fieldset>
  );
}
