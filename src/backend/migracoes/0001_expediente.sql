CREATE TABLE "expedientes" (
	"barbearia_id" uuid NOT NULL,
	"profissional_id" uuid NOT NULL,
	"dia_da_semana" integer NOT NULL,
	"inicio_minutos" integer NOT NULL,
	"fim_minutos" integer NOT NULL,
	CONSTRAINT "expedientes_profissional_id_dia_da_semana_inicio_minutos_pk" PRIMARY KEY("profissional_id","dia_da_semana","inicio_minutos"),
	CONSTRAINT "expedientes_dia_valido" CHECK ("expedientes"."dia_da_semana" between 0 and 6),
	CONSTRAINT "expedientes_periodo_valido" CHECK ("expedientes"."inicio_minutos" >= 0 and "expedientes"."inicio_minutos" < "expedientes"."fim_minutos" and "expedientes"."fim_minutos" <= 1440)
);
--> statement-breakpoint
ALTER TABLE "barbearias" ADD COLUMN "intervalo_minutos" integer DEFAULT 15 NOT NULL;--> statement-breakpoint
ALTER TABLE "expedientes" ADD CONSTRAINT "expedientes_barbearia_id_barbearias_id_fk" FOREIGN KEY ("barbearia_id") REFERENCES "public"."barbearias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expedientes" ADD CONSTRAINT "expedientes_profissional" FOREIGN KEY ("barbearia_id","profissional_id") REFERENCES "public"."profissionais"("barbearia_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "barbearias" ADD CONSTRAINT "barbearias_intervalo_positivo" CHECK ("barbearias"."intervalo_minutos" > 0);