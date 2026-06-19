"use server";

import { AuditAction } from "@prisma/client";
import { addMonths, endOfMonth, format, startOfMonth } from "date-fns";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { assertPermission } from "@/lib/rbac";
import { getTenant } from "@/lib/tenant";
import { toNumber } from "@/lib/utils";

export async function getReportsData() {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:read");
  const organizationId = tenant.organizationId;
  return prisma.report.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
    take: 25
  });
}

export async function generateMonthlyReport(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "reports:export");
  const month = String(formData.get("month") ?? format(new Date(), "yyyy-MM"));
  const start = startOfMonth(new Date(`${month}-01T00:00:00`));
  const end = endOfMonth(start);

  const [paychecks, officeRevenue, expenses, cards, loans, bankAccounts, taxRecords] = await Promise.all([
    prisma.paycheck.findMany({ where: { organizationId: tenant.organizationId, payDate: { gte: start, lte: end } } }),
    prisma.officeRevenue.findMany({ where: { organizationId: tenant.organizationId, serviceDate: { gte: start, lte: end } }, include: { officeClient: true } }),
    prisma.expense.findMany({ where: { organizationId: tenant.organizationId, OR: [{ dueDate: { gte: start, lte: end } }, { createdAt: { gte: start, lte: end } }] }, include: { category: true } }),
    prisma.creditCard.findMany({ where: { organizationId: tenant.organizationId, active: true } }),
    prisma.loan.findMany({ where: { organizationId: tenant.organizationId, active: true } }),
    prisma.bankAccount.findMany({ where: { organizationId: tenant.organizationId, active: true } }),
    prisma.taxRecord.findMany({ where: { organizationId: tenant.organizationId, recordedAt: { gte: start, lte: addMonths(end, 1) } } })
  ]);

  const income =
    paychecks.reduce((sum, item) => sum + toNumber(item.netAmount ?? item.grossAmount), 0) +
    officeRevenue.reduce((sum, item) => sum + toNumber(item.amount), 0);
  const expenseTotal = expenses.reduce((sum, item) => sum + toNumber(item.amount), 0);
  const totalDebt = cards.reduce((sum, item) => sum + toNumber(item.currentBalance), 0) + loans.reduce((sum, item) => sum + toNumber(item.balance), 0);
  const availableCash = bankAccounts.reduce((sum, item) => sum + toNumber(item.currentBalance), 0);

  const report = await prisma.report.create({
    data: {
      organizationId: tenant.organizationId,
      generatedById: tenant.userId,
      type: "MONTHLY",
      title: `Monthly Report ${format(start, "MMMM yyyy")}`,
      periodStart: start,
      periodEnd: end,
      data: {
        summary: {
          income,
          expenses: expenseTotal,
          cashFlow: income - expenseTotal,
          availableCash,
          totalDebt
        },
        officeRevenue: officeRevenue.map((item) => ({
          office: item.officeClient.name,
          serviceDate: item.serviceDate,
          amount: toNumber(item.amount)
        })),
        expenses: expenses.map((item) => ({
          name: item.name,
          category: item.category.name,
          amount: toNumber(item.amount),
          dueDate: item.dueDate
        })),
        debts: [
          ...cards.map((item) => ({ kind: "credit-card", name: item.cardName, balance: toNumber(item.currentBalance), apr: toNumber(item.apr) })),
          ...loans.map((item) => ({ kind: "loan", name: item.customLender ?? item.provider, balance: toNumber(item.balance), apr: toNumber(item.interestRate) }))
        ],
        taxes: taxRecords.map((item) => ({ type: item.type, description: item.description, amount: toNumber(item.amount) }))
      }
    }
  });

  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.CREATE,
    entity: "Report",
    entityId: report.id
  });

  revalidatePath("/reports");
}
