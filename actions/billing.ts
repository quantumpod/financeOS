"use server";

import { prisma } from "@/lib/prisma";
import { assertPermission } from "@/lib/rbac";
import { getTenant } from "@/lib/tenant";

export async function getBillingData() {
  const tenant = await getTenant();
  assertPermission(tenant.role, "billing:manage");
  const [plans, subscription] = await Promise.all([
    prisma.subscriptionPlan.findMany({ orderBy: { amountCents: "asc" } }),
    prisma.subscription.findFirst({
      where: { organizationId: tenant.organizationId },
      include: { plan: true },
      orderBy: { updatedAt: "desc" }
    })
  ]);
  return { plans, subscription };
}
