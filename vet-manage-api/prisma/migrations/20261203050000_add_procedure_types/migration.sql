CREATE TABLE IF NOT EXISTS "procedure_types" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "procedure_types_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "procedure_types_name_lower_key" ON "procedure_types"(LOWER("name"));
CREATE INDEX IF NOT EXISTS "procedure_types_is_active_idx" ON "procedure_types"("is_active");

INSERT INTO "permissions" (
    "id", "module", "action", "display_name", "description", "is_active", "is_visible", "created_at", "updated_at"
)
VALUES
    (gen_random_uuid(), 'procedure-types', 'create', 'Registrar tipos de procedimiento', 'Permite: registrar tipos de procedimiento', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'procedure-types', 'read', 'Consultar tipos de procedimiento', 'Permite: consultar tipos de procedimiento', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("module", "action") DO NOTHING;

INSERT INTO "role_permissions" ("role_id", "permission_id", "granted_at", "created_at", "updated_at")
SELECT r."id", p."id", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "roles" r
CROSS JOIN "permissions" p
WHERE r."name" IN ('administrator', 'veterinary_technician')
  AND r."is_system" = true
  AND p."module" = 'procedure-types'
  AND p."action" IN ('create', 'read')
ON CONFLICT ("role_id", "permission_id") DO NOTHING;
