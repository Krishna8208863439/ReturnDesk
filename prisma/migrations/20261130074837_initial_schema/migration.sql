-- CreateEnum
CREATE TYPE "RequestStatus" AS ENUM ('OPEN', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "ReturnReason" AS ENUM ('DEFECTIVE', 'WRONG_ITEM', 'NOT_AS_DESCRIBED', 'NO_LONGER_NEEDED', 'SIZE_ISSUE', 'DAMAGED_IN_SHIPPING', 'OTHER');

-- CreateEnum
CREATE TYPE "Resolution" AS ENUM ('REFUND', 'REPLACEMENT', 'STORE_CREDIT');

-- CreateTable
CREATE TABLE "ReturnRequest" (
    "id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "customerName" TEXT NOT NULL,
    "customerEmail" TEXT NOT NULL,
    "customerPhone" TEXT NOT NULL,
    "orderNumber" TEXT NOT NULL,
    "itemName" TEXT NOT NULL,
    "itemSku" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "reason" "ReturnReason" NOT NULL,
    "status" "RequestStatus" NOT NULL DEFAULT 'OPEN',
    "resolution" "Resolution",
    "refundAmount" DECIMAL(10,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ReturnRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReturnNote" (
    "id" UUID NOT NULL,
    "requestId" UUID NOT NULL,
    "content" TEXT NOT NULL,
    "authorName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReturnNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReferenceSequence" (
    "year" INTEGER NOT NULL,
    "last" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReferenceSequence_pkey" PRIMARY KEY ("year")
);

-- CreateIndex
CREATE UNIQUE INDEX "ReturnRequest_reference_key" ON "ReturnRequest"("reference");

-- CreateIndex
CREATE INDEX "ReturnRequest_customerEmail_idx" ON "ReturnRequest"("customerEmail");

-- CreateIndex
CREATE INDEX "ReturnRequest_customerName_idx" ON "ReturnRequest"("customerName");

-- CreateIndex
CREATE INDEX "ReturnRequest_orderNumber_idx" ON "ReturnRequest"("orderNumber");

-- CreateIndex
CREATE INDEX "ReturnRequest_reference_idx" ON "ReturnRequest"("reference");

-- CreateIndex
CREATE INDEX "ReturnRequest_status_idx" ON "ReturnRequest"("status");

-- CreateIndex
CREATE INDEX "ReturnRequest_reason_idx" ON "ReturnRequest"("reason");

-- CreateIndex
CREATE INDEX "ReturnRequest_createdAt_idx" ON "ReturnRequest"("createdAt");

-- CreateIndex
CREATE INDEX "ReturnRequest_updatedAt_idx" ON "ReturnRequest"("updatedAt");

-- CreateIndex
CREATE INDEX "ReturnRequest_deletedAt_idx" ON "ReturnRequest"("deletedAt");

-- CreateIndex
CREATE INDEX "ReturnRequest_orderNumber_itemSku_idx" ON "ReturnRequest"("orderNumber", "itemSku");

-- CreateIndex
CREATE INDEX "ReturnNote_requestId_createdAt_idx" ON "ReturnNote"("requestId", "createdAt");

-- AddForeignKey
ALTER TABLE "ReturnNote" ADD CONSTRAINT "ReturnNote_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "ReturnRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Add partial unique index to prevent duplicate live requests
-- A request is "live" if deletedAt IS NULL AND status NOT IN ('REJECTED', 'COMPLETED')
CREATE UNIQUE INDEX "ReturnRequest_unique_live_order_item" 
ON "ReturnRequest"("orderNumber", "itemSku") 
WHERE "deletedAt" IS NULL AND "status" NOT IN ('REJECTED', 'COMPLETED');

-- Add CHECK constraints for business rules
-- Resolution must be set for APPROVED or COMPLETED status
ALTER TABLE "ReturnRequest" ADD CONSTRAINT "ReturnRequest_resolution_required"
CHECK (
  ("status" IN ('APPROVED', 'COMPLETED') AND "resolution" IS NOT NULL)
  OR
  ("status" NOT IN ('APPROVED', 'COMPLETED'))
);

-- REFUND resolution requires positive refundAmount
ALTER TABLE "ReturnRequest" ADD CONSTRAINT "ReturnRequest_refund_amount_required"
CHECK (
  ("resolution" = 'REFUND' AND "refundAmount" > 0)
  OR
  ("resolution" != 'REFUND' OR "resolution" IS NULL)
);

-- REPLACEMENT and STORE_CREDIT require NULL refundAmount
ALTER TABLE "ReturnRequest" ADD CONSTRAINT "ReturnRequest_refund_amount_null"
CHECK (
  ("resolution" IN ('REPLACEMENT', 'STORE_CREDIT') AND "refundAmount" IS NULL)
  OR
  ("resolution" = 'REFUND')
  OR
  ("resolution" IS NULL)
);

-- NULL resolution requires NULL refundAmount
ALTER TABLE "ReturnRequest" ADD CONSTRAINT "ReturnRequest_null_resolution_null_refund"
CHECK (
  ("resolution" IS NULL AND "refundAmount" IS NULL)
  OR
  ("resolution" IS NOT NULL)
);

-- Quantity must be positive
ALTER TABLE "ReturnRequest" ADD CONSTRAINT "ReturnRequest_positive_quantity"
CHECK ("quantity" > 0);

-- Create trigger to make ReturnNote immutable
CREATE OR REPLACE FUNCTION prevent_note_modification()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    RAISE EXCEPTION 'ReturnNote records cannot be updated';
  END IF;
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'ReturnNote records cannot be deleted';
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prevent_return_note_update
BEFORE UPDATE ON "ReturnNote"
FOR EACH ROW EXECUTE FUNCTION prevent_note_modification();

CREATE TRIGGER prevent_return_note_delete
BEFORE DELETE ON "ReturnNote"
FOR EACH ROW EXECUTE FUNCTION prevent_note_modification();
