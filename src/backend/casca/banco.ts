import { sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";

export type Banco = {
  db: NodePgDatabase;
  responde(): Promise<boolean>;
  encerrar(): Promise<void>;
};

export function criarBanco(url: string): Banco {
  const pool = new pg.Pool({ connectionString: url, connectionTimeoutMillis: 3000 });
  // Sem este ouvinte, a queda de uma conexao ociosa encerraria o processo.
  pool.on("error", (erro) => console.error("Conexao com o banco perdida:", erro.message));
  const db = drizzle(pool);

  return {
    db,
    async responde() {
      try {
        await db.execute(sql`select 1`);
        return true;
      } catch {
        return false;
      }
    },
    encerrar: () => pool.end(),
  };
}
