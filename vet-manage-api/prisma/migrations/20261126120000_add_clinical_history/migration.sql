-- Secuencia del número de historia clínica (HC-000001).
CREATE SEQUENCE "clinical_history_number_seq" START WITH 1 INCREMENT BY 1;

-- CreateTable
CREATE TABLE "clinical_histories" (
    "id" UUID NOT NULL,
    "history_number" VARCHAR(12) NOT NULL DEFAULT ('HC-'::text || lpad((nextval('clinical_history_number_seq'::regclass))::text, 6, '0'::text)),
    "patient_id" UUID NOT NULL,
    "antecedents" VARCHAR(150) NOT NULL,
    "current_status" VARCHAR(150) NOT NULL,
    "created_by_user_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clinical_histories_pkey" PRIMARY KEY ("id")
);

-- La secuencia pertenece a la columna: se elimina junto con la tabla.
ALTER SEQUENCE "clinical_history_number_seq" OWNED BY "clinical_histories"."history_number";

-- CreateIndex
CREATE UNIQUE INDEX "clinical_histories_history_number_key" ON "clinical_histories"("history_number");

-- CreateIndex
CREATE UNIQUE INDEX "clinical_histories_patient_id_key" ON "clinical_histories"("patient_id");

-- CreateIndex
CREATE INDEX "clinical_histories_created_by_user_id_idx" ON "clinical_histories"("created_by_user_id");

-- AddForeignKey
ALTER TABLE "clinical_histories" ADD CONSTRAINT "clinical_histories_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinical_histories" ADD CONSTRAINT "clinical_histories_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
