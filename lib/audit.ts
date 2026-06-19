import { AuditAction, Prisma } from "@prisma/client";
import { cookies } from "next/headers";
import { ACTION_FLASH_COOKIE, formatEntityLabel, type ActionFlash } from "@/lib/action-flash";
import { prisma } from "@/lib/prisma";

type AuditInput = {
  organizationId: string;
  actorId?: string;
  action: AuditAction;
  entity: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
};

export async function audit(input: AuditInput) {
  await prisma.auditLog.create({
    data: {
      organizationId: input.organizationId,
      actorId: input.actorId,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId,
      metadata: input.metadata as Prisma.InputJsonValue | undefined
    }
  });

  const kind = input.action === AuditAction.CREATE
    ? "created"
    : input.action === AuditAction.UPDATE
      ? "updated"
      : input.action === AuditAction.DELETE
        ? "deleted"
        : null;
  if (!kind) return;

  const flash: ActionFlash = {
    kind,
    message: `${formatEntityLabel(input.entity)} ${kind} successfully.`
  };
  try {
    const cookieStore = await cookies();
    cookieStore.set(ACTION_FLASH_COOKIE, encodeURIComponent(JSON.stringify(flash)), {
      httpOnly: true,
      maxAge: 60,
      path: "/",
      sameSite: "lax"
    });
  } catch {
    // Audit logging must still succeed in background contexts without mutable cookies.
  }
}
