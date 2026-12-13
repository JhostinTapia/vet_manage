-- HU-01, HU-02 y HU-06: identificación por cédula o RUC y código de país del teléfono de contacto.
CREATE TYPE "IdentificationType" AS ENUM ('CEDULA', 'RUC');

ALTER TABLE "persons"
  ADD COLUMN "identification_type" "IdentificationType" NOT NULL DEFAULT 'CEDULA',
  ADD COLUMN "phone_country_code" VARCHAR(4),
  ALTER COLUMN "identification" TYPE VARCHAR(13);

-- Los clientes que ya tenían teléfono lo registraron con números de Ecuador.
UPDATE "persons" p
SET "phone_country_code" = '+593'
WHERE p."phone" IS NOT NULL
  AND p."phone" NOT LIKE '+%'
  AND EXISTS (SELECT 1 FROM "clients" c WHERE c."person_id" = p."id");
