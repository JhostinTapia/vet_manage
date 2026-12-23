-- HU-34: Receta médica de la atención clínica (una por cita) y sus medicamentos.
-- CreateEnum
CREATE TYPE "MedicationDoseUnit" AS ENUM ('MG', 'MCG', 'G', 'ML', 'UI', 'TABLET', 'CAPSULE', 'DROP', 'DOSE');

-- CreateEnum
CREATE TYPE "AdministrationRoute" AS ENUM ('ORAL', 'SUBCUTANEOUS', 'INTRAMUSCULAR', 'INTRAVENOUS', 'TOPICAL', 'OPHTHALMIC', 'OTIC', 'RECTAL', 'INHALED');

-- CreateTable
CREATE TABLE "prescriptions" (
    "id" UUID NOT NULL,
    "appointment_id" UUID NOT NULL,
    "patient_id" UUID NOT NULL,
    "general_indications" VARCHAR(100),
    "observations" VARCHAR(100),
    "created_by_user_id" UUID NOT NULL,
    "updated_by_user_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "prescriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prescription_items" (
    "id" UUID NOT NULL,
    "prescription_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "medication_name" VARCHAR(100) NOT NULL,
    "presentation" VARCHAR(60) NOT NULL,
    "concentration" VARCHAR(50),
    "dose_amount" DECIMAL(8,2) NOT NULL,
    "dose_unit" "MedicationDoseUnit" NOT NULL,
    "route" "AdministrationRoute" NOT NULL,
    "frequency" VARCHAR(60) NOT NULL,
    "duration" VARCHAR(60) NOT NULL,

    CONSTRAINT "prescription_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "prescriptions_appointment_id_key" ON "prescriptions"("appointment_id");

-- CreateIndex
CREATE INDEX "prescriptions_patient_id_idx" ON "prescriptions"("patient_id");

-- CreateIndex
CREATE INDEX "prescriptions_created_by_user_id_idx" ON "prescriptions"("created_by_user_id");

-- CreateIndex
CREATE INDEX "prescriptions_updated_by_user_id_idx" ON "prescriptions"("updated_by_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "prescription_items_prescription_id_position_key" ON "prescription_items"("prescription_id", "position");

-- AddForeignKey
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_appointment_id_fkey" FOREIGN KEY ("appointment_id") REFERENCES "citas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_updated_by_user_id_fkey" FOREIGN KEY ("updated_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescription_items" ADD CONSTRAINT "prescription_items_prescription_id_fkey" FOREIGN KEY ("prescription_id") REFERENCES "prescriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- La dosis de cada medicamento debe ser mayor a cero (HU-34).
ALTER TABLE "prescription_items" ADD CONSTRAINT "prescription_items_dose_amount_positive" CHECK ("dose_amount" > 0);
