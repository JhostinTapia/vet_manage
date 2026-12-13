-- CreateEnum
CREATE TYPE "DoseUnit" AS ENUM ('ML', 'MG', 'TABLET', 'DOSE');

-- CreateTable
CREATE TABLE "vaccinations" (
    "id" UUID NOT NULL,
    "patient_id" UUID NOT NULL,
    "product_id" UUID,
    "vaccine_name" VARCHAR(150) NOT NULL,
    "laboratory" VARCHAR(100) NOT NULL,
    "lot" VARCHAR(20) NOT NULL,
    "dose_amount" DECIMAL(8,2) NOT NULL,
    "dose_unit" "DoseUnit" NOT NULL,
    "application_date" DATE NOT NULL,
    "next_dose_date" DATE,
    "observations" VARCHAR(500),
    "applied_by_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vaccinations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "vaccinations_patient_id_idx" ON "vaccinations"("patient_id");

-- CreateIndex
CREATE INDEX "vaccinations_application_date_idx" ON "vaccinations"("application_date");

-- AddForeignKey
ALTER TABLE "vaccinations" ADD CONSTRAINT "vaccinations_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vaccinations" ADD CONSTRAINT "vaccinations_applied_by_id_fkey" FOREIGN KEY ("applied_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

