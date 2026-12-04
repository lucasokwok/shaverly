ALTER TABLE "liberacoes_de_acesso" RENAME TO "acessos_da_equipe";--> statement-breakpoint
ALTER TABLE "acessos_da_equipe" DROP CONSTRAINT "liberacoes_email_unico";--> statement-breakpoint
ALTER TABLE "acessos_da_equipe" DROP CONSTRAINT "liberacoes_perfil_valido";--> statement-breakpoint
ALTER TABLE "acessos_da_equipe" DROP CONSTRAINT "liberacoes_barbeiro_com_profissional";--> statement-breakpoint
ALTER TABLE "acessos_da_equipe" DROP CONSTRAINT "liberacoes_de_acesso_barbearia_id_barbearias_id_fk";
--> statement-breakpoint
ALTER TABLE "acessos_da_equipe" DROP CONSTRAINT "liberacoes_profissional";
--> statement-breakpoint
ALTER TABLE "acessos_da_equipe" ADD CONSTRAINT "acessos_da_equipe_barbearia_id_barbearias_id_fk" FOREIGN KEY ("barbearia_id") REFERENCES "public"."barbearias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "acessos_da_equipe" ADD CONSTRAINT "acessos_equipe_profissional" FOREIGN KEY ("barbearia_id","profissional_id") REFERENCES "public"."profissionais"("barbearia_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "acessos_da_equipe" ADD CONSTRAINT "acessos_equipe_email_unico" UNIQUE("email");--> statement-breakpoint
ALTER TABLE "acessos_da_equipe" ADD CONSTRAINT "acessos_equipe_perfil_valido" CHECK ("acessos_da_equipe"."perfil" in ('dono', 'subconta', 'barbeiro'));--> statement-breakpoint
ALTER TABLE "acessos_da_equipe" ADD CONSTRAINT "acessos_equipe_barbeiro_com_profissional" CHECK ("acessos_da_equipe"."perfil" <> 'barbeiro' or "acessos_da_equipe"."profissional_id" is not null);--> statement-breakpoint
ALTER TABLE "acessos_da_equipe" RENAME CONSTRAINT "liberacoes_de_acesso_pkey" TO "acessos_da_equipe_pkey";