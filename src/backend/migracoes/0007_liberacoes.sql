CREATE TABLE "liberacoes_de_acesso" (
	"conta_id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"barbearia_id" uuid NOT NULL,
	"perfil" text NOT NULL,
	"profissional_id" uuid,
	CONSTRAINT "liberacoes_email_unico" UNIQUE("email"),
	CONSTRAINT "liberacoes_perfil_valido" CHECK ("liberacoes_de_acesso"."perfil" in ('dono', 'subconta', 'barbeiro')),
	CONSTRAINT "liberacoes_barbeiro_com_profissional" CHECK ("liberacoes_de_acesso"."perfil" <> 'barbeiro' or "liberacoes_de_acesso"."profissional_id" is not null)
);
--> statement-breakpoint
ALTER TABLE "liberacoes_de_acesso" ADD CONSTRAINT "liberacoes_de_acesso_barbearia_id_barbearias_id_fk" FOREIGN KEY ("barbearia_id") REFERENCES "public"."barbearias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "liberacoes_de_acesso" ADD CONSTRAINT "liberacoes_profissional" FOREIGN KEY ("barbearia_id","profissional_id") REFERENCES "public"."profissionais"("barbearia_id","id") ON DELETE no action ON UPDATE no action;