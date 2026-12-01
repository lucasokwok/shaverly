import { z } from "zod";

// Endereco do Neon Auth (ADR 0007), sem a barra final.
export const urlDoLogin = z.url().transform((url) => url.replace(/\/+$/, ""));
