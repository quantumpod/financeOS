import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { assertPermission } from "@/lib/rbac";
import { getTenant } from "@/lib/tenant";
import { absoluteUrl } from "@/lib/utils";

export async function POST() {
  const tenant = await getTenant();
  assertPermission(tenant.role, "billing:manage");
  const subscription = await prisma.subscription.findFirst({
    where: { organizationId: tenant.organizationId, stripeCustomerId: { not: null } },
    orderBy: { updatedAt: "desc" }
  });
  if (!subscription?.stripeCustomerId) return NextResponse.json({ error: "No Stripe customer exists for this organization." }, { status: 404 });
  const session = await getStripe().billingPortal.sessions.create({
    customer: subscription.stripeCustomerId,
    return_url: absoluteUrl("/billing")
  });
  return NextResponse.json({ url: session.url });
}
