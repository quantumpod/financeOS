import { getBillingData } from "@/actions/billing";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckoutButton, PortalButton } from "@/features/billing/billing-buttons";
import { formatCurrency } from "@/lib/utils";

export default async function BillingPage() {
  const { plans, subscription } = await getBillingData();
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);
  const active = subscription && ["TRIALING", "ACTIVE", "PAST_DUE"].includes(subscription.status);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-normal">Billing</h2>
        <p className="mt-2 text-sm text-muted-foreground">Subscription plans, renewal status, invoices, and payment methods.</p>
      </div>

      {!stripeConfigured ? <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm">Stripe credentials and webhook signing must be configured before checkout is enabled.</div> : null}

      <Card className="glass-panel">
        <CardHeader><CardTitle>Current subscription</CardTitle><CardDescription>Stripe remains the source of truth through signed webhook updates.</CardDescription></CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {subscription ? (
            <div>
              <div className="flex items-center gap-2"><p className="font-medium">{subscription.plan.name}</p><Badge tone={subscription.status === "ACTIVE" ? "success" : subscription.status === "PAST_DUE" ? "warning" : "info"}>{subscription.status}</Badge></div>
              <p className="mt-2 text-sm text-muted-foreground">{subscription.currentPeriodEnd ? `Current period ends ${subscription.currentPeriodEnd.toLocaleDateString()}` : "Billing period pending Stripe confirmation"}</p>
            </div>
          ) : <p className="text-sm text-muted-foreground">No subscription has been created for this organization.</p>}
          {subscription?.stripeCustomerId && stripeConfigured ? <PortalButton /> : null}
        </CardContent>
      </Card>

      <section className="grid gap-4 lg:grid-cols-3">
        {plans.map((plan) => {
          const configured = Boolean(plan.stripePriceId || process.env[`STRIPE_PRICE_${plan.code.toUpperCase()}`]);
          const current = subscription?.planId === plan.id && active;
          return (
            <Card key={plan.id} className="glass-panel">
              <CardHeader><CardTitle>{plan.name}</CardTitle><CardDescription>{plan.description ?? `${plan.seatLimit ?? "Flexible"} team seats`}</CardDescription></CardHeader>
              <CardContent className="grid gap-4">
                <p><span className="text-3xl font-semibold">{formatCurrency(plan.amountCents / 100)}</span><span className="text-sm text-muted-foreground"> / month</span></p>
                {current ? <Badge tone="success">Current plan</Badge> : <CheckoutButton planCode={plan.code} disabled={!stripeConfigured || !configured || Boolean(active)} />}
              </CardContent>
            </Card>
          );
        })}
      </section>
    </div>
  );
}
