import { NextResponse } from "next/server";
import Stripe from "stripe";
import { stripeSubscriptionStatus } from "@/lib/billing-calculations";
import { getStripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

function objectId(value: string | { id: string } | null) {
  if (!value) return undefined;
  return typeof value === "string" ? value : value.id;
}

async function syncSubscription(
  subscription: Stripe.Subscription,
  hints: { organizationId?: string; planId?: string } = {}
) {
  const customerId = objectId(subscription.customer);
  const priceId = subscription.items.data[0]?.price.id;
  const [pricePlan, existing] = await Promise.all([
    priceId ? prisma.subscriptionPlan.findFirst({ where: { stripePriceId: priceId } }) : null,
    prisma.subscription.findFirst({
      where: {
        OR: [
          { stripeSubscriptionId: subscription.id },
          ...(customerId ? [{ stripeCustomerId: customerId }] : [])
        ]
      },
      orderBy: { updatedAt: "desc" }
    })
  ]);
  const organizationId = subscription.metadata.organizationId || hints.organizationId || existing?.organizationId;
  const planId = subscription.metadata.planId || hints.planId || pricePlan?.id || existing?.planId;
  if (!organizationId || !planId) throw new Error(`Unable to resolve tenant or plan for Stripe subscription ${subscription.id}.`);

  const periods = subscription as Stripe.Subscription & { current_period_start?: number; current_period_end?: number };
  const data = {
    organizationId,
    planId,
    stripeSubscriptionId: subscription.id,
    stripeCustomerId: customerId,
    status: stripeSubscriptionStatus(subscription.status),
    currentPeriodStart: periods.current_period_start ? new Date(periods.current_period_start * 1000) : null,
    currentPeriodEnd: periods.current_period_end ? new Date(periods.current_period_end * 1000) : null,
    cancelAtPeriodEnd: subscription.cancel_at_period_end
  };

  if (existing) await prisma.subscription.update({ where: { id: existing.id }, data });
  else await prisma.subscription.create({ data });
  return organizationId;
}

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !webhookSecret) return NextResponse.json({ error: "Stripe webhook is not configured." }, { status: 400 });

  const stripe = getStripe();
  const rawBody = await request.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  const savedEvent = await prisma.webhookEvent.findUnique({ where: { externalId: event.id } });
  if (savedEvent?.processedAt) return NextResponse.json({ received: true, duplicate: true });
  await prisma.webhookEvent.upsert({
    where: { externalId: event.id },
    update: { payload: event as object },
    create: { provider: "stripe", externalId: event.id, eventType: event.type, payload: event as object }
  });

  try {
    let organizationId: string | undefined;
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const subscriptionId = objectId(session.subscription);
      if (subscriptionId) {
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        organizationId = await syncSubscription(subscription, {
          organizationId: session.metadata?.organizationId ?? session.client_reference_id ?? undefined,
          planId: session.metadata?.planId
        });
      }
    } else if (event.type.startsWith("customer.subscription.")) {
      organizationId = await syncSubscription(event.data.object as Stripe.Subscription);
    }
    await prisma.webhookEvent.update({
      where: { externalId: event.id },
      data: { organizationId, processedAt: new Date() }
    });
  } catch (error) {
    console.error("Stripe webhook processing failed", error);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
