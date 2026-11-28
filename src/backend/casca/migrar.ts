import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import type { Banco } from "./banco.js";

export async function migrar({ db }: Banco) {
  await migrate(db, {
    migrationsFolder: fileURLToPath(new URL("../migracoes", import.meta.url)),
  });
}
