BEGIN;

-- Move the existing Batch -> Promotion links to Promotion -> Batch. A promotion
-- linked to more than one lot is copied once per additional lot so no existing
-- lot association or promotional values are lost. Unlinked promotions remain
-- as historical rows with batch_id = NULL.
ALTER TABLE "promotions" ADD COLUMN "batch_id" UUID;

WITH ranked_associations AS (
  SELECT
    "promotion_id",
    "id" AS "batch_id",
    ROW_NUMBER() OVER (PARTITION BY "promotion_id" ORDER BY "id") AS "association_number"
  FROM "batches"
  WHERE "promotion_id" IS NOT NULL
)
UPDATE "promotions" AS promotion
SET "batch_id" = association."batch_id"
FROM ranked_associations AS association
WHERE association."promotion_id" = promotion."id"
  AND association."association_number" = 1;

WITH ranked_associations AS (
  SELECT
    "promotion_id",
    "id" AS "batch_id",
    ROW_NUMBER() OVER (PARTITION BY "promotion_id" ORDER BY "id") AS "association_number"
  FROM "batches"
  WHERE "promotion_id" IS NOT NULL
)
INSERT INTO "promotions" ("id", "percentage", "start_date", "end_date", "promotional_price", "batch_id")
SELECT
  gen_random_uuid(),
  promotion."percentage",
  promotion."start_date",
  promotion."end_date",
  promotion."promotional_price",
  association."batch_id"
FROM ranked_associations AS association
JOIN "promotions" AS promotion ON promotion."id" = association."promotion_id"
WHERE association."association_number" > 1;

ALTER TABLE "batches" DROP CONSTRAINT "batches_promotion_id_fkey";
DROP INDEX "batches_promotion_id_idx";
ALTER TABLE "batches" DROP COLUMN "promotion_id";

ALTER TABLE "promotions"
  ADD CONSTRAINT "promotions_batch_id_fkey"
  FOREIGN KEY ("batch_id") REFERENCES "batches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "promotions_batch_id_start_date_end_date_idx"
  ON "promotions"("batch_id", "start_date", "end_date");

COMMIT;
