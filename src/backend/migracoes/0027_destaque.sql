ALTER TABLE "barbearias" ADD COLUMN "destaque_id" uuid;--> statement-breakpoint
ALTER TABLE "barbearias" ADD COLUMN "priorizar_destaque" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "barbearias" ADD CONSTRAINT "barbearias_destaque" FOREIGN KEY ("id","destaque_id") REFERENCES "public"."profissionais"("barbearia_id","id") ON DELETE no action ON UPDATE no action;