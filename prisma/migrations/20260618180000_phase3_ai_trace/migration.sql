-- Preserve model and response identifiers for AI extraction traceability.
ALTER TABLE "DocumentExtraction" ADD COLUMN "model" TEXT;
ALTER TABLE "DocumentExtraction" ADD COLUMN "responseId" TEXT;
