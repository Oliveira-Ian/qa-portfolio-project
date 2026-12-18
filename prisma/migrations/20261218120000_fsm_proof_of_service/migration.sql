-- CreateEnum
CREATE TYPE "ChecklistItemType" AS ENUM ('CONDITION', 'YES_NO', 'NUMBER', 'CHOICE', 'TEXT', 'PHOTO');

-- CreateEnum
CREATE TYPE "PhotoStage" AS ENUM ('BEFORE', 'DURING', 'AFTER');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "WorkOrderEventType" ADD VALUE 'CHECKLIST_CHANGED';
ALTER TYPE "WorkOrderEventType" ADD VALUE 'PHOTO_ADDED';
ALTER TYPE "WorkOrderEventType" ADD VALUE 'PHOTO_REMOVED';
ALTER TYPE "WorkOrderEventType" ADD VALUE 'SIGNED';

-- AlterTable
ALTER TABLE "WorkOrder" ADD COLUMN     "checklistName" TEXT;

-- AlterTable
ALTER TABLE "WorkOrderType" ADD COLUMN     "checklistTemplateId" TEXT,
ADD COLUMN     "requiresPhoto" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "requiresSignature" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "ChecklistTemplate" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChecklistTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChecklistTemplateItem" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "type" "ChecklistItemType" NOT NULL,
    "label" TEXT NOT NULL,
    "help" TEXT,
    "required" BOOLEAN NOT NULL DEFAULT true,
    "requiresPhoto" BOOLEAN NOT NULL DEFAULT false,
    "options" TEXT[],
    "unit" TEXT,
    "min" DECIMAL(12,3),
    "max" DECIMAL(12,3),

    CONSTRAINT "ChecklistTemplateItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkOrderChecklistItem" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "workOrderId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "type" "ChecklistItemType" NOT NULL,
    "label" TEXT NOT NULL,
    "help" TEXT,
    "required" BOOLEAN NOT NULL,
    "requiresPhoto" BOOLEAN NOT NULL,
    "options" TEXT[],
    "unit" TEXT,
    "min" DECIMAL(12,3),
    "max" DECIMAL(12,3),
    "value" TEXT,
    "note" TEXT,
    "answeredById" INTEGER,
    "answeredByName" TEXT,
    "answeredAt" TIMESTAMP(3),

    CONSTRAINT "WorkOrderChecklistItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Photo" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "workOrderId" TEXT,
    "equipmentId" TEXT,
    "checklistItemId" TEXT,
    "stage" "PhotoStage",
    "caption" TEXT,
    "storageKey" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "createdById" INTEGER NOT NULL,
    "createdByName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Photo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkOrderSignature" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "workOrderId" TEXT NOT NULL,
    "signerName" TEXT,
    "signerDocument" TEXT,
    "storageKey" TEXT,
    "missingReason" TEXT,
    "signedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "collectedById" INTEGER NOT NULL,
    "collectedByName" TEXT NOT NULL,

    CONSTRAINT "WorkOrderSignature_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ChecklistTemplate_companyId_id_key" ON "ChecklistTemplate"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ChecklistTemplate_companyId_name_key" ON "ChecklistTemplate"("companyId", "name");

-- CreateIndex
CREATE INDEX "ChecklistTemplateItem_companyId_templateId_position_idx" ON "ChecklistTemplateItem"("companyId", "templateId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "ChecklistTemplateItem_companyId_id_key" ON "ChecklistTemplateItem"("companyId", "id");

-- CreateIndex
CREATE INDEX "WorkOrderChecklistItem_companyId_workOrderId_position_idx" ON "WorkOrderChecklistItem"("companyId", "workOrderId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "WorkOrderChecklistItem_companyId_id_key" ON "WorkOrderChecklistItem"("companyId", "id");

-- CreateIndex
CREATE INDEX "Photo_companyId_workOrderId_createdAt_idx" ON "Photo"("companyId", "workOrderId", "createdAt");

-- CreateIndex
CREATE INDEX "Photo_companyId_equipmentId_createdAt_idx" ON "Photo"("companyId", "equipmentId", "createdAt");

-- CreateIndex
CREATE INDEX "Photo_companyId_checklistItemId_idx" ON "Photo"("companyId", "checklistItemId");

-- CreateIndex
CREATE UNIQUE INDEX "Photo_companyId_id_key" ON "Photo"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "WorkOrderSignature_companyId_id_key" ON "WorkOrderSignature"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "WorkOrderSignature_companyId_workOrderId_key" ON "WorkOrderSignature"("companyId", "workOrderId");

-- CreateIndex
CREATE INDEX "WorkOrderType_companyId_checklistTemplateId_idx" ON "WorkOrderType"("companyId", "checklistTemplateId");

-- AddForeignKey
ALTER TABLE "WorkOrderType" ADD CONSTRAINT "WorkOrderType_companyId_checklistTemplateId_fkey" FOREIGN KEY ("companyId", "checklistTemplateId") REFERENCES "ChecklistTemplate"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChecklistTemplate" ADD CONSTRAINT "ChecklistTemplate_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChecklistTemplateItem" ADD CONSTRAINT "ChecklistTemplateItem_companyId_templateId_fkey" FOREIGN KEY ("companyId", "templateId") REFERENCES "ChecklistTemplate"("companyId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkOrderChecklistItem" ADD CONSTRAINT "WorkOrderChecklistItem_companyId_workOrderId_fkey" FOREIGN KEY ("companyId", "workOrderId") REFERENCES "WorkOrder"("companyId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Photo" ADD CONSTRAINT "Photo_companyId_workOrderId_fkey" FOREIGN KEY ("companyId", "workOrderId") REFERENCES "WorkOrder"("companyId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Photo" ADD CONSTRAINT "Photo_companyId_equipmentId_fkey" FOREIGN KEY ("companyId", "equipmentId") REFERENCES "Equipment"("companyId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Photo" ADD CONSTRAINT "Photo_companyId_checklistItemId_fkey" FOREIGN KEY ("companyId", "checklistItemId") REFERENCES "WorkOrderChecklistItem"("companyId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkOrderSignature" ADD CONSTRAINT "WorkOrderSignature_companyId_workOrderId_fkey" FOREIGN KEY ("companyId", "workOrderId") REFERENCES "WorkOrder"("companyId", "id") ON DELETE CASCADE ON UPDATE CASCADE;


-- A photo belongs to a work order or to an equipment, never both nor neither.
ALTER TABLE "Photo" ADD CONSTRAINT "Photo_one_owner_check"
  CHECK (num_nonnulls("workOrderId", "equipmentId") = 1);

-- A signature is a drawing, or the reason there is none.
ALTER TABLE "WorkOrderSignature" ADD CONSTRAINT "WorkOrderSignature_drawing_or_reason_check"
  CHECK (num_nonnulls("storageKey", "missingReason") = 1);

-- Row-level security (docs/adr/0012).
ALTER TABLE "ChecklistTemplate" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ChecklistTemplate" FORCE ROW LEVEL SECURITY;
CREATE POLICY company_isolation ON "ChecklistTemplate"
  USING ("companyId" = current_setting('app.current_company_id', true))
  WITH CHECK ("companyId" = current_setting('app.current_company_id', true));

ALTER TABLE "ChecklistTemplateItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ChecklistTemplateItem" FORCE ROW LEVEL SECURITY;
CREATE POLICY company_isolation ON "ChecklistTemplateItem"
  USING ("companyId" = current_setting('app.current_company_id', true))
  WITH CHECK ("companyId" = current_setting('app.current_company_id', true));

ALTER TABLE "WorkOrderChecklistItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WorkOrderChecklistItem" FORCE ROW LEVEL SECURITY;
CREATE POLICY company_isolation ON "WorkOrderChecklistItem"
  USING ("companyId" = current_setting('app.current_company_id', true))
  WITH CHECK ("companyId" = current_setting('app.current_company_id', true));

ALTER TABLE "Photo" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Photo" FORCE ROW LEVEL SECURITY;
CREATE POLICY company_isolation ON "Photo"
  USING ("companyId" = current_setting('app.current_company_id', true))
  WITH CHECK ("companyId" = current_setting('app.current_company_id', true));

ALTER TABLE "WorkOrderSignature" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WorkOrderSignature" FORCE ROW LEVEL SECURITY;
CREATE POLICY company_isolation ON "WorkOrderSignature"
  USING ("companyId" = current_setting('app.current_company_id', true))
  WITH CHECK ("companyId" = current_setting('app.current_company_id', true));

