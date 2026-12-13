-- AlterEnum
ALTER TYPE "PurchaseOrderStatus" ADD VALUE 'PARTIALLY_RECEIVED';
ALTER TYPE "PurchaseOrderStatus" ADD VALUE 'RECEIVED';

-- AlterTable
ALTER TABLE "purchase_order_items" ADD COLUMN "received_quantity" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "purchase_order_receipts" (
    "id" UUID NOT NULL,
    "purchase_order_id" UUID NOT NULL,
    "received_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "user_id" UUID NOT NULL,

    CONSTRAINT "purchase_order_receipts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "purchase_order_receipt_items" (
    "id" UUID NOT NULL,
    "receipt_id" UUID NOT NULL,
    "purchase_order_item_id" UUID NOT NULL,
    "batch_id" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,

    CONSTRAINT "purchase_order_receipt_items_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "inventory_movements" ADD COLUMN "purchase_order_receipt_item_id" UUID;

-- CreateIndex
CREATE INDEX "purchase_order_receipts_purchase_order_id_received_at_idx" ON "purchase_order_receipts"("purchase_order_id", "received_at");

-- CreateIndex
CREATE INDEX "purchase_order_receipt_items_receipt_id_idx" ON "purchase_order_receipt_items"("receipt_id");

-- CreateIndex
CREATE INDEX "purchase_order_receipt_items_purchase_order_item_id_idx" ON "purchase_order_receipt_items"("purchase_order_item_id");

-- CreateIndex
CREATE INDEX "purchase_order_receipt_items_batch_id_idx" ON "purchase_order_receipt_items"("batch_id");

-- CreateIndex
CREATE INDEX "inventory_movements_purchase_order_receipt_item_id_idx" ON "inventory_movements"("purchase_order_receipt_item_id");

-- AddForeignKey
ALTER TABLE "purchase_order_receipts" ADD CONSTRAINT "purchase_order_receipts_purchase_order_id_fkey" FOREIGN KEY ("purchase_order_id") REFERENCES "purchase_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order_receipts" ADD CONSTRAINT "purchase_order_receipts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order_receipt_items" ADD CONSTRAINT "purchase_order_receipt_items_receipt_id_fkey" FOREIGN KEY ("receipt_id") REFERENCES "purchase_order_receipts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order_receipt_items" ADD CONSTRAINT "purchase_order_receipt_items_purchase_order_item_id_fkey" FOREIGN KEY ("purchase_order_item_id") REFERENCES "purchase_order_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order_receipt_items" ADD CONSTRAINT "purchase_order_receipt_items_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "batches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_purchase_order_receipt_item_id_fkey" FOREIGN KEY ("purchase_order_receipt_item_id") REFERENCES "purchase_order_receipt_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;
