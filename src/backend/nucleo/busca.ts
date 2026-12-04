// Busca de fichas no balcao, por trecho de nome, telefone e login (RF-076).
export type FichaListada = { nome: string; telefone: string; login: string | null };
export type Busca = { nome: string; telefone: string; login: string };

const MINIMO = 3;
const CAMPOS = ["nome", "telefone", "login"] as const;

// Sem maiusculas, acentos e caracteres especiais.
const simplificar = (texto: string) =>
  texto
    .normalize("NFD")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

// A busca comeca quando algum campo tem 3 caracteres; dai todos os preenchidos valem.
export function filtrarFichas<F extends FichaListada>(fichas: F[], busca: Busca): F[] {
  const trechos = CAMPOS.map((campo) => [campo, simplificar(busca[campo])] as const);
  if (!trechos.some(([, trecho]) => trecho.length >= MINIMO)) return [];
  const achadas = fichas.filter((ficha) =>
    trechos.every(([campo, trecho]) => simplificar(ficha[campo] ?? "").includes(trecho)),
  );
  // A ordem nao depende da configuracao do banco.
  return achadas.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}
