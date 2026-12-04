-- Reescrita a mao: o SQL gerado apagava uma restricao antes da chave que dependia dela.
-- So renomeia; nenhum dado ou restricao e recriado.
ALTER TABLE "cadastros_de_clientes" RENAME TO "fichas_de_clientes";
--> statement-breakpoint
ALTER TABLE "agendamentos" RENAME COLUMN "cadastro_id" TO "ficha_id";
--> statement-breakpoint
ALTER TABLE "fichas_de_clientes" RENAME CONSTRAINT "cadastros_de_clientes_pkey" TO "fichas_de_clientes_pkey";
--> statement-breakpoint
ALTER TABLE "fichas_de_clientes" RENAME CONSTRAINT "cadastros_telefone_unico" TO "fichas_telefone_unico";
--> statement-breakpoint
ALTER TABLE "fichas_de_clientes" RENAME CONSTRAINT "cadastros_conta_unica" TO "fichas_conta_unica";
--> statement-breakpoint
ALTER TABLE "fichas_de_clientes" RENAME CONSTRAINT "cadastros_da_barbearia" TO "fichas_da_barbearia";
--> statement-breakpoint
ALTER TABLE "fichas_de_clientes" RENAME CONSTRAINT "cadastros_de_clientes_barbearia_id_barbearias_id_fk" TO "fichas_de_clientes_barbearia_id_barbearias_id_fk";
--> statement-breakpoint
ALTER TABLE "fichas_de_clientes" RENAME CONSTRAINT "cadastros_de_clientes_conta_de_cliente_id_contas_de_clientes_id" TO "fichas_de_clientes_conta_de_cliente_id_contas_de_clientes_id_fk";
--> statement-breakpoint
ALTER TABLE "agendamentos" RENAME CONSTRAINT "agendamentos_cadastro" TO "agendamentos_ficha";
--> statement-breakpoint
ALTER INDEX "agendamentos_do_cadastro" RENAME TO "agendamentos_da_ficha";