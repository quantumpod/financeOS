import crypto from "node:crypto";
import { AuditAction, DocumentKind } from "@prisma/client";
import { NextResponse } from "next/server";
import { audit } from "@/lib/audit";
import { apiErrorResponse } from "@/lib/api-error";
import { getSupabaseAdmin } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";
import { assertPermission } from "@/lib/rbac";
import { getTenant } from "@/lib/tenant";

const allowedMimeTypes = new Set(["application/pdf", "image/png", "image/jpeg", "image/webp"]);
const maxBytes = 10 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    const tenant = await getTenant();
    assertPermission(tenant.role, "documents:write");
    const formData = await request.formData();
    const file = formData.get("file");
    const kind = formData.get("kind");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "A file is required." }, { status: 400 });
    }

    if (!allowedMimeTypes.has(file.type)) {
      return NextResponse.json({ error: "Only PDF, PNG, JPEG, and WebP files are supported." }, { status: 400 });
    }

    if (file.size > maxBytes) {
      return NextResponse.json({ error: "File must be 10 MB or smaller." }, { status: 400 });
    }

    const documentKind = Object.values(DocumentKind).includes(kind as DocumentKind) ? (kind as DocumentKind) : DocumentKind.OTHER;
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    const storagePath = `${tenant.organizationId}/${crypto.randomUUID()}-${safeName}`;
    const supabase = getSupabaseAdmin();
    const bucket = process.env.SUPABASE_STORAGE_BUCKET ?? "financeos-documents";
    const bytes = Buffer.from(await file.arrayBuffer());
    const upload = await supabase.storage.from(bucket).upload(storagePath, bytes, {
      contentType: file.type,
      upsert: false
    });

    if (upload.error) throw new Error(`Supabase upload failed: ${upload.error.message}`);

    let document;
    try {
      document = await prisma.document.create({
        data: {
          organizationId: tenant.organizationId,
          uploadedById: tenant.userId,
          kind: documentKind,
          fileName: file.name,
          mimeType: file.type,
          storagePath,
          sizeBytes: file.size
        }
      });
    } catch (error) {
      await supabase.storage.from(bucket).remove([storagePath]);
      throw error;
    }

    await audit({
      organizationId: tenant.organizationId,
      actorId: tenant.userId,
      action: AuditAction.CREATE,
      entity: "Document",
      entityId: document.id
    });

    return NextResponse.json({ documentId: document.id });
  } catch (error) {
    return apiErrorResponse(error, "Unable to upload the document.");
  }
}
