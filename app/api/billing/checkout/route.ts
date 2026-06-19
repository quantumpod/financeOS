import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { absoluteUrl } from "@/lib/utils";
import { getStripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { assertPermission } from "@/lib/rbac";
import { getTenant } from "@/lib/tenant";

export async function POST(request: Request) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "billing:manage");
  const { planCode } = await request.json();
  const plan = await prisma.subscriptionPlan.findUniqueOrThrow({ where: { code: String(planCode) } });
  const environmentPrice = process.env[`STRIPE_PRICE_${plan.code.toUpperCase()}`];
  const priceId = plan.stripePriceId ?? environmentPrice;

  if (!priceId) {
    return NextResponse.json({ error: "This plan is missing a Stripe price id." }, { status: 400 });
  }

  const stripe = getStripe();
  if (!plan.stripePriceId && environmentPrice) {
    await prisma.subscriptionPlan.update({ where: { id: plan.id }, data: { stripePriceId: environmentPrice } });
  }
  const existing = await prisma.subscription.findFirst({
    where: { organizationId: tenant.organizationId },
    orderBy: { updatedAt: "desc" }
  });
  if (existing?.stripeCustomerId && ["TRIALING", "ACTIVE", "PAST_DUE"].includes(existing.status)) {
    const portal = await stripe.billingPortal.sessions.create({
      customer: existing.stripeCustomerId,
      return_url: absoluteUrl("/billing")
    });
    return NextResponse.json({ url: portal.url });
  }

  const parameters: Stripe.Checkout.SessionCreateParams = {
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: absoluteUrl("/billing?checkout=success"),
    cancel_url: absoluteUrl("/billing?checkout=cancelled"),
    client_reference_id: tenant.organizationId,
    allow_promotion_codes: true,
    billing_address_collection: "auto",
    subscription_data: {
      metadata: {
        organizationId: tenant.organizationId,
        planId: plan.id
      }
    },
    metadata: {
      organizationId: tenant.organizationId,
      planId: plan.id
    }
  };
  if (existing?.stripeCustomerId) parameters.customer = existing.stripeCustomerId;
  else parameters.customer_email = tenant.user.email;

  const session = await stripe.checkout.sessions.create(parameters);

  return NextResponse.json({ url: session.url });
}
