-- Phase 6: model fallback rule + revision history
CREATE TYPE "ModelFallback" AS ENUM ('STILLS_PDF', 'PDF_ONLY', 'HIDE');
ALTER TABLE "property_models" ADD COLUMN "fallbackRule" "ModelFallback" NOT NULL DEFAULT 'STILLS_PDF';
CREATE TABLE "model_revisions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "propertyId" UUID NOT NULL,
  "modelId" UUID,
  "revision" INTEGER NOT NULL,
  "fileName" VARCHAR(200) NOT NULL,
  "storageKey" VARCHAR(300) NOT NULL,
  "sourceKey" VARCHAR(300),
  "posterKey" VARCHAR(300),
  "captureKeys" JSONB,
  "fileSizeBytes" INTEGER NOT NULL,
  "triangles" INTEGER,
  "levelsCount" INTEGER,
  "status" "ModelStatus" NOT NULL,
  "failureReason" VARCHAR(300),
  "processedAt" TIMESTAMPTZ(3),
  "archivedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "model_revisions_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "model_revisions_propertyId_revision_idx" ON "model_revisions"("propertyId", "revision");
ALTER TABLE "model_revisions" ADD CONSTRAINT "model_revisions_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "model_revisions" ADD CONSTRAINT "model_revisions_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "property_models"("id") ON DELETE SET NULL ON UPDATE CASCADE;
