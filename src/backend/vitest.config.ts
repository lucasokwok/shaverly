import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const arquivoEnv = fileURLToPath(new URL("../../.env", import.meta.url));
if (existsSync(arquivoEnv)) process.loadEnvFile(arquivoEnv);

export default defineConfig({
  test: {
    include: ["testes/**/*.test.ts"],
    globalSetup: "testes/preparar-banco.ts",
  },
});
