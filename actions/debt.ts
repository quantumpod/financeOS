"use server";

import { AuditAction, DebtStrategyType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import { creditUtilization, monthlyInterest, projectDebtFreeDate, rankDebts, type DebtInput } from "@/lib/calculations";
import { formString, optionalFormString } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { assertPermission } from "@/lib/rbac";
import { getTenant } from "@/lib/tenant";
import { toNumber } from "@/lib/utils";
import { creditCardSchema, creditCardUpdateSchema, loanSchema, loanUpdateSchema } from "@/lib/validations";

export async function getDebtData() {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:read");
  const organizationId = tenant.organizationId;
  const [cards, loans, strategies, recommendations] = await Promise.all([
    prisma.creditCard.findMany({ where: { organizationId, active: true }, orderBy: { dueDate: "asc" } }),
    prisma.loan.findMany({ where: { organizationId, active: true }, orderBy: { dueDate: "asc" } }),
    prisma.debtStrategy.findMany({ where: { organizationId }, include: { items: true }, orderBy: { createdAt: "desc" }, take: 4 }),
    prisma.aIRecommendation.findMany({ where: { organizationId, status: "OPEN" }, orderBy: { createdAt: "desc" }, take: 6 })
  ]);

  return {
    cards: cards.map((card) => ({
      ...card,
      apr: toNumber(card.apr),
      creditLimit: toNumber(card.creditLimit),
      currentBalance: toNumber(card.currentBalance),
      minimumPayment: toNumber(card.minimumPayment),
      utilization: creditUtilization(toNumber(card.currentBalance), toNumber(card.creditLimit)),
      monthlyInterest: monthlyInterest(toNumber(card.currentBalance), toNumber(card.apr))
    })),
    loans: loans.map((loan) => ({
      ...loan,
      balance: toNumber(loan.balance),
      interestRate: toNumber(loan.interestRate),
      monthlyPayment: toNumber(loan.monthlyPayment),
      monthlyInterest: monthlyInterest(toNumber(loan.balance), toNumber(loan.interestRate))
    })),
    strategies,
    recommendations
  };
}

export async function createCreditCard(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const parsed = creditCardSchema.parse(Object.fromEntries(formData));

  const card = await prisma.creditCard.create({
    data: {
      organizationId: tenant.organizationId,
      ...parsed
    }
  });

  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.CREATE,
    entity: "CreditCard",
    entityId: card.id
  });

  revalidatePath("/debt");
  revalidatePath("/dashboard");
}

export async function createLoan(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const parsed = loanSchema.parse({
    provider: formString(formData, "provider"),
    customLender: optionalFormString(formData, "customLender"),
    balance: formString(formData, "balance"),
    interestRate: formString(formData, "interestRate"),
    monthlyPayment: formString(formData, "monthlyPayment"),
    dueDate: formString(formData, "dueDate"),
    remainingPayments: formString(formData, "remainingPayments"),
    notes: optionalFormString(formData, "notes")
  });

  const loan = await prisma.loan.create({
    data: {
      organizationId: tenant.organizationId,
      ...parsed
    }
  });

  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.CREATE,
    entity: "Loan",
    entityId: loan.id
  });

  revalidatePath("/debt");
  revalidatePath("/dashboard");
}

export async function updateCreditCard(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const parsed = creditCardUpdateSchema.parse(Object.fromEntries(formData));
  const card = await prisma.creditCard.update({
    where: { id: parsed.id, organizationId: tenant.organizationId, active: true },
    data: {
      bank: parsed.bank,
      cardName: parsed.cardName,
      apr: parsed.apr,
      creditLimit: parsed.creditLimit,
      currentBalance: parsed.currentBalance,
      minimumPayment: parsed.minimumPayment,
      dueDate: parsed.dueDate,
      closingDate: parsed.closingDate
    }
  });
  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.UPDATE,
    entity: "CreditCard",
    entityId: card.id
  });
  revalidatePath("/debt");
  revalidatePath("/dashboard");
}

export async function updateLoan(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const parsed = loanUpdateSchema.parse({
    id: formString(formData, "id"),
    provider: formString(formData, "provider"),
    customLender: optionalFormString(formData, "customLender"),
    balance: formString(formData, "balance"),
    interestRate: formString(formData, "interestRate"),
    monthlyPayment: formString(formData, "monthlyPayment"),
    dueDate: formString(formData, "dueDate"),
    remainingPayments: formString(formData, "remainingPayments"),
    notes: optionalFormString(formData, "notes")
  });
  const loan = await prisma.loan.update({
    where: { id: parsed.id, organizationId: tenant.organizationId, active: true },
    data: {
      provider: parsed.provider,
      customLender: parsed.customLender,
      balance: parsed.balance,
      interestRate: parsed.interestRate,
      monthlyPayment: parsed.monthlyPayment,
      dueDate: parsed.dueDate,
      remainingPayments: parsed.remainingPayments,
      notes: parsed.notes
    }
  });
  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.UPDATE,
    entity: "Loan",
    entityId: loan.id
  });
  revalidatePath("/debt");
  revalidatePath("/dashboard");
}

export async function generateDebtStrategy(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const strategy = formString(formData, "strategy") as DebtStrategyType;
  const extraPayment = Number(formString(formData, "extraPayment") || 0);

  const [cards, loans] = await Promise.all([
    prisma.creditCard.findMany({ where: { organizationId: tenant.organizationId, active: true } }),
    prisma.loan.findMany({ where: { organizationId: tenant.organizationId, active: true } })
  ]);

  const debts: DebtInput[] = [
    ...cards.map((card) => ({
      id: card.id,
      label: card.cardName,
      balance: toNumber(card.currentBalance),
      apr: toNumber(card.apr),
      minimumPayment: toNumber(card.minimumPayment),
      kind: "credit-card" as const
    })),
    ...loans.map((loan) => ({
      id: loan.id,
      label: loan.customLender ?? loan.provider,
      balance: toNumber(loan.balance),
      apr: toNumber(loan.interestRate),
      minimumPayment: toNumber(loan.monthlyPayment),
      kind: "loan" as const
    }))
  ];

  const ranked = rankDebts(debts, strategy === "AVALANCHE" ? "AVALANCHE" : "SNOWBALL");
  const projection = projectDebtFreeDate(debts, extraPayment);

  const record = await prisma.debtStrategy.create({
    data: {
      organizationId: tenant.organizationId,
      type: strategy,
      name: strategy === "AVALANCHE" ? "Avalanche Strategy" : "Snowball Strategy",
      extraPayment,
      projectedDebtFreeAt: projection.date,
      items: {
        create: ranked.map((debt, index) => ({
          rank: index + 1,
          startingBalance: debt.balance,
          creditCardId: debt.kind === "credit-card" ? debt.id : undefined,
          loanId: debt.kind === "loan" ? debt.id : undefined
        }))
      }
    }
  });

  await prisma.aIRecommendation.create({
    data: {
      organizationId: tenant.organizationId,
      title: `${record.name} generated`,
      body: `Projected debt-free date is ${projection.date.toLocaleDateString()} with estimated interest paid of ${projection.interestPaid.toFixed(2)}.`,
      metadata: { strategy, extraPayment, months: projection.months }
    }
  });

  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.CREATE,
    entity: "DebtStrategy",
    entityId: record.id
  });

  revalidatePath("/debt");
  revalidatePath("/dashboard");
}

export async function deleteCreditCard(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const id = formString(formData, "id");
  await prisma.creditCard.update({ where: { id, organizationId: tenant.organizationId }, data: { active: false } });
  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.DELETE,
    entity: "CreditCard",
    entityId: id
  });
  revalidatePath("/debt");
  revalidatePath("/dashboard");
}

export async function deleteLoan(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const id = formString(formData, "id");
  await prisma.loan.update({ where: { id, organizationId: tenant.organizationId }, data: { active: false } });
  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.DELETE,
    entity: "Loan",
    entityId: id
  });
  revalidatePath("/debt");
  revalidatePath("/dashboard");
}
