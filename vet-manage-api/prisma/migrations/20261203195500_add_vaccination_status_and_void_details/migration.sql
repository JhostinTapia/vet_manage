-- CreateEnum
CREATE TYPE "VaccinationStatus" AS ENUM ('ACTIVE', 'VOIDED');

-- AlterTable
ALTER TABLE "vaccinations"
    ADD COLUMN "status" "VaccinationStatus" NOT NULL DEFAULT 'ACTIVE',
    ADD COLUMN "voided_at" TIMESTAMP(3),
    ADD COLUMN "voided_by_id" UUID,
    ADD COLUMN "void_reason" VARCHAR(500);

-- AddForeignKey
ALTER TABLE "vaccinations" ADD CONSTRAINT "vaccinations_voided_by_id_fkey" FOREIGN KEY ("voided_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
