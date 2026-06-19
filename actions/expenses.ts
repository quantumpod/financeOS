"use server";

import { AuditAction, Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import { SYSTEM_EXPENSE_CATEGORIES } from "@/lib/constants";
import { formString, optionalDate, optionalFormString } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { assertPermission } from "@/lib/rbac";
import { getTenant } from "@/lib/tenant";
import { toNumber } from "@/lib/utils";
import { budgetSchema, budgetUpdateSchema, expenseSchema, expenseUpdateSchema } from "@/lib/validations";

async function resolveExpenseCategoryId(organizationId: string, categoryId?: string) {
  if (!categoryId) return undefined;
  const category = await prisma.expenseCategory.findFirstOrThrow({
    where: {
      id: categoryId,
      OR: [{ organizationId }, { organizationId: null, system: true }]
    },
    select: { id: true }
  });
  return category.id;
}

export async function getExpenseData() {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:read");
  const organizationId = tenant.organizationId;
  await Promise.all(
    SYSTEM_EXPENSE_CATEGORIES.map((category) =>
      prisma.expenseCategory.upsert({
        where: { systemKey: category.slug },
        update: { ...category, system: true },
        create: { ...category, systemKey: category.slug, system: true }
      })
    )
  );

  const [categories, expenses, budgets] = await Promise.all([
    prisma.expenseCategory.findMany({
      where: { OR: [{ organizationId }, { organizationId: null, system: true }] },
      orderBy: [{ system: "desc" }, { name: "asc" }]
    }),
    prisma.expense.findMany({
      where: { organizationId },
      include: { category: true },
      orderBy: [{ dueDate: "desc" }, { createdAt: "desc" }],
      take: 100
    }),
    prisma.budget.findMany({
      where: { organizationId },
      include: { category: true, expenses: true },
      orderBy: { periodStart: "desc" }
    })
  ]);

  return {
    categories,
    expenses: expenses.map((expense) => ({ ...expense, amount: toNumber(expense.amount) })),
    budgets: budgets.map((budget) => ({
      ...budget,
      limitAmount: toNumber(budget.limitAmount),
      alertThreshold: toNumber(budget.alertThreshold),
      spent: budget.expenses.reduce((sum, expense) => sum + toNumber(expense.amount), 0)
    }))
  };
}

export async function createExpense(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");

  const parsed = expenseSchema.parse({
    clientMutationId: optionalFormString(formData, "clientMutationId"),
    name: formString(formData, "name"),
    categoryId: formString(formData, "categoryId"),
    amount: formString(formData, "amount"),
    kind: formString(formData, "kind"),
    frequency: formString(formData, "frequency"),
    dueDate: optionalFormString(formData, "dueDate"),
    paidAt: optionalFormString(formData, "paidAt"),
    merchant: optionalFormString(formData, "merchant"),
    notes: optionalFormString(formData, "notes")
  });

  const category = await prisma.expenseCategory.findFirstOrThrow({
    where: {
      id: parsed.categoryId,
      OR: [{ organizationId: tenant.organizationId }, { organizationId: null, system: true }]
    }
  });

  if (parsed.clientMutationId) {
    const existing = await prisma.expense.findFirst({
      where: { organizationId: tenant.organizationId, clientMutationId: parsed.clientMutationId },
      select: { id: true }
    });
    if (existing) return;
  }

  let expense;
  try {
    expense = await prisma.expense.create({
      data: {
        organizationId: tenant.organizationId,
        clientMutationId: parsed.clientMutationId,
        categoryId: category.id,
        name: parsed.name,
        amount: parsed.amount,
        kind: parsed.kind,
        frequency: parsed.frequency,
        dueDate: optionalDate(parsed.dueDate),
        paidAt: optionalDate(parsed.paidAt),
        merchant: parsed.merchant,
        notes: parsed.notes
      }
    });
  } catch (error) {
    if (parsed.clientMutationId && error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return;
    throw error;
  }

  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.CREATE,
    entity: "Expense",
    entityId: expense.id
  });

  revalidatePath("/expenses");
  revalidatePath("/dashboard");
}

export async function deleteExpense(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const id = formString(formData, "id");

  await prisma.expense.delete({ where: { id, organizationId: tenant.organizationId } });
  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.DELETE,
    entity: "Expense",
    entityId: id
  });

  revalidatePath("/expenses");
  revalidatePath("/dashboard");
}

export async function updateExpense(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const parsed = expenseUpdateSchema.parse({
    id: formString(formData, "id"),
    name: formString(formData, "name"),
    categoryId: formString(formData, "categoryId"),
    amount: formString(formData, "amount"),
    kind: formString(formData, "kind"),
    frequency: formString(formData, "frequency"),
    dueDate: optionalFormString(formData, "dueDate"),
    paidAt: optionalFormString(formData, "paidAt"),
    merchant: optionalFormString(formData, "merchant"),
    notes: optionalFormString(formData, "notes")
  });
  const categoryId = await resolveExpenseCategoryId(tenant.organizationId, parsed.categoryId);
  const expense = await prisma.expense.update({
    where: { id: parsed.id, organizationId: tenant.organizationId },
    data: {
      categoryId,
      name: parsed.name,
      amount: parsed.amount,
      kind: parsed.kind,
      frequency: parsed.frequency,
      dueDate: optionalDate(parsed.dueDate),
      paidAt: optionalDate(parsed.paidAt),
      merchant: parsed.merchant,
      notes: parsed.notes
    }
  });
  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.UPDATE,
    entity: "Expense",
    entityId: expense.id
  });
  revalidatePath("/expenses");
  revalidatePath("/dashboard");
}

export async function createBudget(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const parsed = budgetSchema.parse({
    name: formString(formData, "name"),
    categoryId: optionalFormString(formData, "categoryId"),
    limitAmount: formString(formData, "limitAmount"),
    periodStart: formString(formData, "periodStart"),
    periodEnd: formString(formData, "periodEnd"),
    alertThreshold: formString(formData, "alertThreshold")
  });

  const categoryId = await resolveExpenseCategoryId(tenant.organizationId, parsed.categoryId);
  const budget = await prisma.budget.create({
    data: {
      organizationId: tenant.organizationId,
      categoryId,
      name: parsed.name,
      limitAmount: parsed.limitAmount,
      periodStart: new Date(parsed.periodStart),
      periodEnd: new Date(parsed.periodEnd),
      alertThreshold: parsed.alertThreshold
    }
  });

  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.CREATE,
    entity: "Budget",
    entityId: budget.id
  });

  revalidatePath("/expenses");
  revalidatePath("/dashboard");
}

export async function updateBudget(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const parsed = budgetUpdateSchema.parse({
    id: formString(formData, "id"),
    name: formString(formData, "name"),
    categoryId: optionalFormString(formData, "categoryId"),
    limitAmount: formString(formData, "limitAmount"),
    periodStart: formString(formData, "periodStart"),
    periodEnd: formString(formData, "periodEnd"),
    alertThreshold: formString(formData, "alertThreshold")
  });
  const categoryId = await resolveExpenseCategoryId(tenant.organizationId, parsed.categoryId);
  const budget = await prisma.budget.update({
    where: { id: parsed.id, organizationId: tenant.organizationId },
    data: {
      name: parsed.name,
      categoryId: categoryId ?? null,
      limitAmount: parsed.limitAmount,
      periodStart: new Date(parsed.periodStart),
      periodEnd: new Date(parsed.periodEnd),
      alertThreshold: parsed.alertThreshold
    }
  });
  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.UPDATE,
    entity: "Budget",
    entityId: budget.id
  });
  revalidatePath("/expenses");
  revalidatePath("/dashboard");
}

export async function deleteBudget(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const id = formString(formData, "id");
  const budget = await prisma.budget.findFirstOrThrow({
    where: { id, organizationId: tenant.organizationId }
  });
  await prisma.budget.delete({ where: { id: budget.id, organizationId: tenant.organizationId } });
  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.DELETE,
    entity: "Budget",
    entityId: budget.id
  });
  revalidatePath("/expenses");
  revalidatePath("/dashboard");
}
