import type { SubscriptionStatus } from "@prisma/client";

export function stripeSubscriptionStatus(status: string): SubscriptionStatus {
  switch (status) {
    case "trialing": return "TRIALING";
    case "active": return "ACTIVE";
    case "past_due": return "PAST_DUE";
    case "canceled":
    case "unpaid": return "CANCELED";
    default: return "INCOMPLETE";
  }
}
