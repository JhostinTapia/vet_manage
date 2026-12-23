-- HU-30: Atención clínica registrada durante una cita.
CREATE TABLE "clinical_attentions" (
    "id" UUID NOT NULL,
    "appointment_id" UUID NOT NULL,
    "patient_id" UUID NOT NULL,
    "client_id" UUID NOT NULL,
    "clinical_history_id" UUID NOT NULL,
    "reason_for_visit" VARCHAR(200) NOT NULL,
    "diagnosis" VARCHAR(700) NOT NULL,
    "observations" VARCHAR(200),
    "created_by_user_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clinical_attentions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "clinical_attentions_appointment_id_key" UNIQUE ("appointment_id"),
    CONSTRAINT "clinical_attentions_appointment_id_fkey" FOREIGN KEY ("appointment_id") REFERENCES "citas"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "clinical_attentions_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "clinical_attentions_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "clinical_attentions_clinical_history_id_fkey" FOREIGN KEY ("clinical_history_id") REFERENCES "clinical_histories"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "clinical_attentions_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "clinical_attentions_patient_id_idx" ON "clinical_attentions"("patient_id");
CREATE INDEX "clinical_attentions_clinical_history_id_idx" ON "clinical_attentions"("clinical_history_id");
CREATE INDEX "clinical_attentions_created_by_user_id_idx" ON "clinical_attentions"("created_by_user_id");
