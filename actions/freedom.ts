"use server";

import { AuditAction } from "@prisma/client";
import { endOfMonth, isWithinInterval, startOfMonth } from "date-fns";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import {
  automaticEmploymentMonthForecast,
  financialFreedomProjection,
  monthlyRecurringAmount,
  officeRevenueForecast,
  type DebtInput
} from "@/lib/calculations";
import { formString, optionalDate, optionalFormString } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { assertPermission } from "@/lib/rbac";
import { getTenant } from "@/lib/tenant";
import { toNumber } from "@/lib/utils";
import { financialGoalSchema, freedomScenarioSchema } from "@/lib/validations";

async function buildFreedomSnapshot(organizationId: string) {
  const [employment, offices, expenses, cards, loans, accounts] = await Promise.all([
    prisma.employmentIncome.findMany({ where: { organizationId, endDate: null } }),
    prisma.officeClient.findMany({ where: { organizationId, active: true } }),
    prisma.expense.findMany({ where: { organizationId } }),
    prisma.creditCard.findMany({ where: { organizationId, active: true } }),
    prisma.loan.findMany({ where: { organizationId, active: true } }),
    prisma.bankAccount.findMany({ where: { organizationId, active: true } })
  ]);
  const employmentForecasts = employment.map((income) => automaticEmploymentMonthForecast({
    hourlyRate: toNumber(income.hourlyRate),
    hoursPerDay: toNumber(income.hoursPerDay),
    daysWorked: income.daysWorked,
    paySchedule: income.paySchedule,
    federalIncomeTaxRate: toNumber(income.federalIncomeTaxRate),
    socialSecurityTaxRate: toNumber(income.socialSecurityTaxRate),
    medicareTaxRate: toNumber(income.medicareTaxRate),
    californiaStateIncomeTaxRate: toNumber(income.californiaStateIncomeTaxRate),
    californiaStateDiTaxRate: toNumber(income.californiaStateDiTaxRate),
    otherDeductions: toNumber(income.otherDeductions)
  }));
  const monthlyEmploymentIncome = employmentForecasts.reduce((sum, forecast) => sum + forecast.monthlyNet, 0);
  const monthlyBusinessRevenue = offices.reduce((sum, office) => sum + officeRevenueForecast(toNumber(office.dailyRate), office.serviceDays.length).monthlyRevenue, 0);
  const month = { start: startOfMonth(new Date()), end: endOfMonth(new Date()) };
  const monthlyExpenses = expenses.reduce((sum, expense) => {
    const amount = toNumber(expense.amount);
    if (expense.kind === "RECURRING") return sum + monthlyRecurringAmount(amount, expense.frequency);
    const date = expense.dueDate ?? expense.createdAt;
    return isWithinInterval(date, month) ? sum + amount : sum;
  }, 0);
  const debts: DebtInput[] = [
    ...cards.map((card) => ({ id: card.id, label: card.cardName, balance: toNumber(card.currentBalance), apr: toNumber(card.apr), minimumPayment: toNumber(card.minimumPayment), kind: "credit-card" as const })),
    ...loans.map((loan) => ({ id: loan.id, label: loan.customLender ?? loan.provider, balance: toNumber(loan.balance), apr: toNumber(loan.interestRate), minimumPayment: toNumber(loan.monthlyPayment), kind: "loan" as const }))
  ];
  return {
    monthlyIncome: monthlyEmploymentIncome + monthlyBusinessRevenue,
    monthlyEmploymentIncome,
    monthlyBusinessRevenue,
    monthlyExpenses,
    currentCash: accounts.reduce((sum, account) => sum + toNumber(account.currentBalance), 0),
    workDayIncome: employment.reduce((highest, income) => Math.max(highest, toNumber(income.hourlyRate) * toNumber(income.hoursPerDay)), 0),
    debts
  };
}

function serializeProjection(projection: ReturnType<typeof financialFreedomProjection>) {
  return {
    ...projection,
    baselineDebtFreeDate: projection.baselineDebtFreeDate.toISOString(),
    debtFreeDate: projection.debtFreeDate.toISOString()
  };
}

export async function getFreedomData() {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:read");
  const [snapshot, goals, scenarios] = await Promise.all([
    buildFreedomSnapshot(tenant.organizationId),
    prisma.financialGoal.findMany({ where: { organizationId: tenant.organizationId }, orderBy: { createdAt: "desc" } }),
    prisma.financialForecastScenario.findMany({ where: { organizationId: tenant.organizationId }, orderBy: { createdAt: "desc" }, take: 20 })
  ]);
  const baseline = financialFreedomProjection({
    ...snapshot,
    extraMonthlyPayment: 0,
    extraWorkDays: 0,
    revenueIncreasePercent: 0,
    emergencyFundMonths: 6
  });
  return {
    snapshot,
    baseline: serializeProjection(baseline),
    goals: goals.map((goal) => ({ ...goal, targetAmount: toNumber(goal.targetAmount), currentAmount: toNumber(goal.currentAmount) })),
    scenarios
  };
}

export async function createFinancialGoal(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const parsed = financialGoalSchema.parse({
    type: formString(formData, "type"),
    name: formString(formData, "name"),
    targetAmount: formString(formData, "targetAmount"),
    currentAmount: formString(formData, "currentAmount"),
    targetDate: optionalFormString(formData, "targetDate")
  });
  const goal = await prisma.financialGoal.create({
    data: { organizationId: tenant.organizationId, ...parsed, targetDate: optionalDate(parsed.targetDate) }
  });
  await audit({ organizationId: tenant.organizationId, actorId: tenant.userId, action: AuditAction.CREATE, entity: "FinancialGoal", entityId: goal.id });
  revalidatePath("/freedom");
}

export async function updateFinancialGoal(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const id = formString(formData, "id");
  const parsed = financialGoalSchema.parse({
    type: formString(formData, "type"),
    name: formString(formData, "name"),
    targetAmount: formString(formData, "targetAmount"),
    currentAmount: formString(formData, "currentAmount"),
    targetDate: optionalFormString(formData, "targetDate")
  });
  const goal = await prisma.financialGoal.update({
    where: { id, organizationId: tenant.organizationId },
    data: { ...parsed, targetDate: optionalDate(parsed.targetDate) }
  });
  await audit({ organizationId: tenant.organizationId, actorId: tenant.userId, action: AuditAction.UPDATE, entity: "FinancialGoal", entityId: goal.id });
  revalidatePath("/freedom");
}

export async function deleteFinancialGoal(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const id = formString(formData, "id");
  await prisma.financialGoal.delete({ where: { id, organizationId: tenant.organizationId } });
  await audit({ organizationId: tenant.organizationId, actorId: tenant.userId, action: AuditAction.DELETE, entity: "FinancialGoal", entityId: id });
  revalidatePath("/freedom");
}

export async function runFreedomScenario(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const parsed = freedomScenarioSchema.parse({
    name: formString(formData, "name"),
    extraMonthlyPayment: formString(formData, "extraMonthlyPayment"),
    extraWorkDays: formString(formData, "extraWorkDays"),
    revenueIncreasePercent: formString(formData, "revenueIncreasePercent"),
    emergencyFundMonths: formString(formData, "emergencyFundMonths")
  });
  const snapshot = await buildFreedomSnapshot(tenant.organizationId);
  const projection = financialFreedomProjection({ ...snapshot, ...parsed });
  const scenario = await prisma.financialForecastScenario.create({
    data: {
      organizationId: tenant.organizationId,
      name: parsed.name,
      input: { ...parsed, snapshot: { ...snapshot, debts: snapshot.debts } },
      output: serializeProjection(projection)
    }
  });
  await audit({ organizationId: tenant.organizationId, actorId: tenant.userId, action: AuditAction.CREATE, entity: "FinancialForecastScenario", entityId: scenario.id });
  revalidatePath("/freedom");
}

export async function deleteFreedomScenario(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const id = formString(formData, "id");
  await prisma.financialForecastScenario.delete({ where: { id, organizationId: tenant.organizationId } });
  await audit({ organizationId: tenant.organizationId, actorId: tenant.userId, action: AuditAction.DELETE, entity: "FinancialForecastScenario", entityId: id });
  revalidatePath("/freedom");
}
