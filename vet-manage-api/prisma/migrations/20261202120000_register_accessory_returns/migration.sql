BEGIN;

-- Las devoluciones históricas carecen de estos datos.
ALTER TABLE "product_returns"
  ADD COLUMN "product_condition" TEXT,
  ADD COLUMN "user_id" UUID REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "permissions"
  ("id", "module", "action", "display_name", "description", "created_at", "updated_at")
VALUES
  (gen_random_uuid(), 'inventory', 'register-sale-return', 'Registrar devoluciones de accesorios',
   'Permite: registrar devoluciones de accesorios', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("module", "action") DO NOTHING;

INSERT INTO "role_permissions" ("role_id", "permission_id", "created_at", "updated_at")
SELECT r."id", p."id", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "roles" r
JOIN "permissions" p ON p."module" = 'inventory' AND p."action" = 'register-sale-return'
WHERE r."name" IN ('warehouse_keeper', 'superadmin') AND NOT r."permissions_customized"
ON CONFLICT ("role_id", "permission_id") DO NOTHING;

COMMIT;
