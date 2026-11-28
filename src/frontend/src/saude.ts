import { z } from "zod";

const respostaDeSaude = z.object({ banco: z.enum(["conectado", "indisponivel"]) });

export type SituacaoDoSistema = "verificando" | "no-ar" | "sem-banco" | "sem-servidor";

export async function consultarSituacao(): Promise<SituacaoDoSistema> {
  try {
    const resposta = await fetch("/api/saude");
    const { banco } = respostaDeSaude.parse(await resposta.json());
    return banco === "conectado" ? "no-ar" : "sem-banco";
  } catch {
    return "sem-servidor";
  }
}
