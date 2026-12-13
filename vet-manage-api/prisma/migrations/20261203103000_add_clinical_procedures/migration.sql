CREATE TABLE "procedures" (
    "id" UUID NOT NULL,
    "procedure_type_id" UUID NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "description" TEXT,
    "base_price" DECIMAL(12,2) NOT NULL,
    "prerequisites" TEXT,
    "requires_hospitalization" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "procedures_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "procedures_procedure_type_id_fkey" FOREIGN KEY ("procedure_type_id") REFERENCES "procedure_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "procedures_base_price_nonnegative_check" CHECK ("base_price" >= 0)
);

CREATE UNIQUE INDEX "procedures_type_name_lower_key" ON "procedures"("procedure_type_id", LOWER("name"));
CREATE INDEX "procedures_procedure_type_id_is_active_idx" ON "procedures"("procedure_type_id", "is_active");

CREATE TABLE "procedure_supplies" (
    "procedure_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,

    CONSTRAINT "procedure_supplies_pkey" PRIMARY KEY ("procedure_id", "product_id"),
    CONSTRAINT "procedure_supplies_procedure_id_fkey" FOREIGN KEY ("procedure_id") REFERENCES "procedures"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "procedure_supplies_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "procedure_supplies_quantity_positive_check" CHECK ("quantity" > 0)
);

CREATE INDEX "procedure_supplies_product_id_idx" ON "procedure_supplies"("product_id");

INSERT INTO "permissions" (
    "id", "module", "action", "display_name", "description", "is_active", "is_visible", "created_at", "updated_at"
)
VALUES
    (gen_random_uuid(), 'procedures', 'create', 'Registrar procedimientos del catálogo', 'Permite: registrar procedimientos del catálogo', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'procedures', 'read', 'Consultar procedimientos del catálogo', 'Permite: consultar procedimientos del catálogo', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'inventory', 'read', 'Consultar inventario', 'Permite: consultar inventario', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("module", "action") DO NOTHING;

INSERT INTO "role_permissions" ("role_id", "permission_id", "granted_at", "created_at", "updated_at")
SELECT r."id", p."id", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "roles" r
CROSS JOIN "permissions" p
WHERE r."name" IN ('administrator', 'veterinary_technician')
  AND r."is_system" = true
  AND (
      (p."module" = 'procedures' AND p."action" IN ('create', 'read'))
      OR (r."name" = 'veterinary_technician' AND p."module" = 'inventory' AND p."action" = 'read')
  )
ON CONFLICT ("role_id", "permission_id") DO NOTHING;
