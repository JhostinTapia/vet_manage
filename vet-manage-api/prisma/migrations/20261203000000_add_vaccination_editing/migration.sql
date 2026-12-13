-- AlterTable
ALTER TABLE "vaccinations" ADD COLUMN "vaccine_id" VARCHAR(100);

-- CreateTable
CREATE TABLE "vaccination_changes" (
    "id" UUID NOT NULL,
    "vaccination_id" UUID NOT NULL,
    "field" VARCHAR(30) NOT NULL,
    "previous_value" VARCHAR(500),
    "new_value" VARCHAR(500),
    "changed_by_id" UUID NOT NULL,
    "changed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vaccination_changes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "vaccination_changes_vaccination_id_changed_at_idx" ON "vaccination_changes"("vaccination_id", "changed_at");

-- AddForeignKey
ALTER TABLE "vaccination_changes" ADD CONSTRAINT "vaccination_changes_vaccination_id_fkey" FOREIGN KEY ("vaccination_id") REFERENCES "vaccinations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vaccination_changes" ADD CONSTRAINT "vaccination_changes_changed_by_id_fkey" FOREIGN KEY ("changed_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
