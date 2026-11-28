import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./casca/esquema.ts",
  out: "./migracoes",
});
