import { criarBanco } from "../casca/banco.js";
import { migrar } from "../casca/migrar.js";

export default async function prepararBanco() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Defina DATABASE_URL (veja .env.example)");
  const banco = criarBanco(url);
  try {
    await migrar(banco);
  } finally {
    await banco.encerrar();
  }
}
