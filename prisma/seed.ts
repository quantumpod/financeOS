import { PrismaClient } from "@prisma/client";
import { SYSTEM_EXPENSE_CATEGORIES } from "../lib/constants";

const prisma = new PrismaClient();

const plans = [
  {
    code: "starter",
    name: "Starter",
    amountCents: 1900,
    stripePriceId: process.env.STRIPE_PRICE_STARTER || undefined,
    seatLimit: 2,
    featureLimits: { plaidConnections: 2, aiMessages: 100, documentUploads: 25 }
  },
  {
    code: "pro",
    name: "Pro",
    amountCents: 4900,
    stripePriceId: process.env.STRIPE_PRICE_PRO || undefined,
    seatLimit: 6,
    featureLimits: { plaidConnections: 10, aiMessages: 1000, documentUploads: 250 }
  },
  {
    code: "business",
    name: "Business",
    amountCents: 9900,
    stripePriceId: process.env.STRIPE_PRICE_BUSINESS || undefined,
    seatLimit: 20,
    featureLimits: { plaidConnections: 50, aiMessages: 5000, documentUploads: 1000 }
  }
];

async function main() {
  for (const plan of plans) {
    await prisma.subscriptionPlan.upsert({
      where: { code: plan.code },
      update: plan,
      create: plan
    });
  }

  for (const category of SYSTEM_EXPENSE_CATEGORIES) {
    await prisma.expenseCategory.upsert({
      where: { systemKey: category.slug },
      update: { ...category, system: true },
      create: { ...category, systemKey: category.slug, system: true }
    });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
