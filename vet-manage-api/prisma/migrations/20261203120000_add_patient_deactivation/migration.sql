-- AlterTable: baja definitiva de paciente (HU-09)
ALTER TABLE "patients"
  ADD COLUMN "deactivated_at" TIMESTAMP(3),
  ADD COLUMN "deactivated_by_id" UUID,
  ADD COLUMN "deactivation_reason" VARCHAR(500);

-- CreateIndex
CREATE INDEX "patients_deactivated_by_id_idx" ON "patients"("deactivated_by_id");

-- AddForeignKey
ALTER TABLE "patients"
  ADD CONSTRAINT "patients_deactivated_by_id_fkey"
  FOREIGN KEY ("deactivated_by_id") REFERENCES "users"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
