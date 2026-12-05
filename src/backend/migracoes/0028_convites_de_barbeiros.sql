CREATE TABLE "convites_de_barbeiros" (
	"barbearia_id" uuid NOT NULL,
	"profissional_id" uuid NOT NULL,
	"email" text NOT NULL,
	CONSTRAINT "convites_de_barbeiros_barbearia_id_profissional_id_pk" PRIMARY KEY("barbearia_id","profissional_id"),
	CONSTRAINT "convites_email_unico" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "convites_de_barbeiros" ADD CONSTRAINT "convites_de_barbeiros_barbearia_id_barbearias_id_fk" FOREIGN KEY ("barbearia_id") REFERENCES "public"."barbearias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "convites_de_barbeiros" ADD CONSTRAINT "convites_profissional" FOREIGN KEY ("barbearia_id","profissional_id") REFERENCES "public"."profissionais"("barbearia_id","id") ON DELETE no action ON UPDATE no action;