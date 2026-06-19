"use server";

import { AuditAction, DocumentKind } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import { documentExtractionJsonSchema, documentExtractionResultSchema } from "@/lib/ai-schemas";
import { getOpenAI, openAIDocumentModel } from "@/lib/openai";
import { formString } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { assertPermission } from "@/lib/rbac";
import { getSupabaseAdmin } from "@/lib/supabase";
import { getTenant } from "@/lib/tenant";

export async function getDocumentsData() {
  const tenant = await getTenant();
  assertPermission(tenant.role, "documents:write");
  const organizationId = tenant.organizationId;
  return prisma.document.findMany({
    where: { organizationId },
    include: { extraction: true },
    orderBy: { createdAt: "desc" },
    take: 50
  });
}

export async function recordDocumentUpload(input: {
  fileName: string;
  mimeType: string;
  storagePath: string;
  sizeBytes: number;
  kind: DocumentKind;
}) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "documents:write");

  const document = await prisma.document.create({
    data: {
      organizationId: tenant.organizationId,
      uploadedById: tenant.userId,
      fileName: input.fileName,
      mimeType: input.mimeType,
      storagePath: input.storagePath,
      sizeBytes: input.sizeBytes,
      kind: input.kind
    }
  });

  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.CREATE,
    entity: "Document",
    entityId: document.id
  });

  revalidatePath("/documents");
  return document;
}

export async function extractDocumentText(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "documents:write");
  const documentId = formString(formData, "documentId");
  const supplementalText = formString(formData, "rawText");

  const document = await prisma.document.findFirstOrThrow({
    where: { id: documentId, organizationId: tenant.organizationId }
  });

  await prisma.document.update({
    where: { id: document.id },
    data: { status: "PROCESSING" }
  });

  try {
    const bucket = process.env.SUPABASE_STORAGE_BUCKET ?? "financeos-documents";
    const download = await getSupabaseAdmin().storage.from(bucket).download(document.storagePath);
    if (download.error || !download.data) throw new Error(download.error?.message ?? "Document download failed.");
    const bytes = Buffer.from(await download.data.arrayBuffer());
    const dataUrl = `data:${document.mimeType};base64,${bytes.toString("base64")}`;
    const fileContent = document.mimeType === "application/pdf"
      ? { type: "input_file" as const, filename: document.fileName, file_data: dataUrl }
      : { type: "input_image" as const, detail: "high" as const, image_url: dataUrl };
    const response = await getOpenAI().responses.create({
      model: openAIDocumentModel,
      instructions:
        "Extract only information visible in the financial document. Normalize amounts as positive numeric values, preserve dates when present, categorize conservatively, and lower confidence when uncertain. Never invent missing values.",
      input: [{
        role: "user",
        content: [
          { type: "input_text", text: supplementalText ? `Extract this document. Additional user context: ${supplementalText}` : "Extract this financial document." },
          fileContent
        ]
      }],
      text: {
        format: {
          type: "json_schema",
          name: "financial_document_extraction",
          strict: true,
          schema: documentExtractionJsonSchema as unknown as Record<string, unknown>
        }
      },
      metadata: { organizationId: tenant.organizationId, documentId: document.id }
    });
    const extractedData = documentExtractionResultSchema.parse(JSON.parse(response.output_text || "{}"));

    await prisma.$transaction([
      prisma.documentExtraction.upsert({
        where: { documentId: document.id },
        update: {
          rawText: supplementalText || null,
          extractedData,
          confidence: extractedData.confidence,
          model: openAIDocumentModel,
          responseId: response.id
        },
        create: {
          organizationId: tenant.organizationId,
          documentId: document.id,
          rawText: supplementalText || null,
          extractedData,
          confidence: extractedData.confidence,
          model: openAIDocumentModel,
          responseId: response.id
        }
      }),
      prisma.document.update({ where: { id: document.id }, data: { status: "EXTRACTED" } })
    ]);

    await audit({
      organizationId: tenant.organizationId,
      actorId: tenant.userId,
      action: AuditAction.UPDATE,
      entity: "Document",
      entityId: document.id,
      metadata: { extraction: true, model: openAIDocumentModel, responseId: response.id }
    });
  } catch (error) {
    await prisma.document.update({ where: { id: document.id }, data: { status: "FAILED" } });
    throw error;
  } finally {
    revalidatePath("/documents");
  }
}
