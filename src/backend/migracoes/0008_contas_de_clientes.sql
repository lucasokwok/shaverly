CREATE TABLE "contas_de_clientes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conta_id" text NOT NULL,
	"nome" text NOT NULL,
	"email" text NOT NULL,
	"telefone" text NOT NULL,
	CONSTRAINT "contas_de_clientes_conta_unica" UNIQUE("conta_id"),
	CONSTRAINT "contas_de_clientes_email_unico" UNIQUE("email"),
	CONSTRAINT "contas_de_clientes_telefone_unico" UNIQUE("telefone")
);
