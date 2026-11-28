import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

const mensagem = "O nucleo e puro: receba o valor por parametro e deixe o efeito na casca.";

export default defineConfig(
  globalIgnores(["**/dist/**", "prototypes/**", ".agents/**", ".claude/**", "docs/**"]),
  js.configs.recommended,
  tseslint.configs.recommended,
  { languageOptions: { globals: { ...globals.node, ...globals.browser } } },
  // Restricoes do Functional Core (ADR 0002).
  {
    files: ["src/backend/nucleo/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^(pg|drizzle-orm|fastify|node:)|/casca/",
              message: mensagem,
            },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        { name: "fetch", message: mensagem },
        { name: "process", message: mensagem },
      ],
      "no-restricted-properties": [
        "error",
        { object: "Date", property: "now", message: mensagem },
        { object: "Math", property: "random", message: mensagem },
      ],
      "no-restricted-syntax": [
        "error",
        { selector: "NewExpression[callee.name='Date'][arguments.length=0]", message: mensagem },
      ],
    },
  },
);
