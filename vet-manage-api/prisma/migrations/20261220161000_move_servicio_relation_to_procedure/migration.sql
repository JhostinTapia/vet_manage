-- Move the optional agenda service relation from Servicio (1:1) to Procedure (N:1).

ALTER TABLE "servicios" DROP CONSTRAINT IF EXISTS "servicios_procedure_id_fkey";

DROP INDEX IF EXISTS "servicios_procedure_id_key";

ALTER TABLE "servicios" DROP COLUMN IF EXISTS "procedure_id";

ALTER TABLE "procedures" ADD COLUMN IF NOT EXISTS "servicio_id" UUID;

CREATE INDEX IF NOT EXISTS "procedures_servicio_id_idx" ON "procedures"("servicio_id");

ALTER TABLE "procedures" ADD CONSTRAINT "procedures_servicio_id_fkey"
  FOREIGN KEY ("servicio_id") REFERENCES "servicios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
