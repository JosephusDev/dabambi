-- Migration personalizada (o Drizzle não exprime EXCLUSION CONSTRAINTS nem índices trigram).

-- 1) Protecção contra marcações sobrepostas, garantida pela própria BD.
--    btree_gist permite combinar igualdade (consultant_id) com sobreposição de intervalos (&&) num índice GiST.
--    '[)' = intervalo fechado no início e aberto no fim: uma reunião que termina às 10:00
--    não colide com outra que começa às 10:00. As marcações canceladas libertam o horário.
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE "appointments"
  ADD CONSTRAINT "appointments_sem_sobreposicao"
  EXCLUDE USING gist ("consultant_id" WITH =, tstzrange("inicio", "fim", '[)') WITH &&)
  WHERE ("estado" <> 'cancelada');
--> statement-breakpoint

-- 2) Pesquisa de clientes (RF03) por nome, e-mail, telefone, NIF e empresa com ILIKE '%termo%'.
--    Índices GIN trigram tornam estas pesquisas rápidas mesmo com o curinga no início.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "user_name_trgm_idx" ON "user" USING gin ("name" gin_trgm_ops);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "user_email_trgm_idx" ON "user" USING gin ("email" gin_trgm_ops);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "user_phone_trgm_idx" ON "user" USING gin ("phone" gin_trgm_ops);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "clients_nif_trgm_idx" ON "clients" USING gin ("nif" gin_trgm_ops);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "clients_nome_empresa_trgm_idx" ON "clients" USING gin ("nome_empresa" gin_trgm_ops);
