-- CreateTable
CREATE TABLE "clinical_history_corrections" (
    "id" UUID NOT NULL,
    "clinical_history_id" UUID NOT NULL,
    "reason" VARCHAR(150) NOT NULL,
    "antecedents" VARCHAR(150) NOT NULL,
    "created_by_user_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinical_history_corrections_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "clinical_history_corrections_clinical_history_id_idx" ON "clinical_history_corrections"("clinical_history_id");

-- CreateIndex
CREATE INDEX "clinical_history_corrections_created_by_user_id_idx" ON "clinical_history_corrections"("created_by_user_id");

-- AddForeignKey
ALTER TABLE "clinical_history_corrections" ADD CONSTRAINT "clinical_history_corrections_clinical_history_id_fkey" FOREIGN KEY ("clinical_history_id") REFERENCES "clinical_histories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinical_history_corrections" ADD CONSTRAINT "clinical_history_corrections_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
