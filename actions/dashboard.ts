"use server";

import { addMonths, format, isWithinInterval, subMonths } from "date-fns";
import { getTenant } from "@/lib/tenant";
import { endOfCurrentMonth, formatCurrency, startOfCurrentMonth, toNumber } from "@/lib/utils";
import {
  automaticEmploymentMonthForecast,
  creditUtilization,
  emergencyFundGoal,
  healthScore,
  monthlyInterest,
  officeRevenueForecast,
  savingsRate
} from "@/lib/calculations";
import { prisma } from "@/lib/prisma";
import { assertPermission } from "@/lib/rbac";

export async function getDashboardData() {
  const tenant = await getTenant();
  assertPermission(tenant.role, "dashboard:read");
  const organizationId = tenant.organizationId;
  const now = new Date();
  const monthStart = startOfCurrentMonth(now);
  const monthEnd = endOfCurrentMonth(now);
  const sixMonthsAgo = startOfCurrentMonth(subMonths(now, 5));

  const [
    bankAccounts,
    employmentIncomes,
    paychecks,
    officeRevenue,
    officeClients,
    expenses,
    budgets,
    creditCards,
    loans,
    upcomingBills,
    recommendations
  ] = await Promise.all([
    prisma.bankAccount.findMany({ where: { organizationId, active: true } }),
    prisma.employmentIncome.findMany({ where: { organizationId, endDate: null } }),
    prisma.paycheck.findMany({
      where: { organizationId, payDate: { gte: sixMonthsAgo, lte: monthEnd } },
      orderBy: { payDate: "asc" }
    }),
    prisma.officeRevenue.findMany({
      where: { organizationId, serviceDate: { gte: sixMonthsAgo, lte: monthEnd } },
      include: { officeClient: true },
      orderBy: { serviceDate: "asc" }
    }),
    prisma.officeClient.findMany({ where: { organizationId, active: true } }),
    prisma.expense.findMany({
      where: {
        organizationId,
        OR: [{ dueDate: { gte: sixMonthsAgo, lte: monthEnd } }, { createdAt: { gte: sixMonthsAgo, lte: monthEnd } }]
      },
      include: { category: true },
      orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }]
    }),
    prisma.budget.findMany({
      where: { organizationId, periodStart: { lte: monthEnd }, periodEnd: { gte: monthStart } },
      include: { category: true, expenses: true }
    }),
    prisma.creditCard.findMany({ where: { organizationId, active: true }, orderBy: { dueDate: "asc" } }),
    prisma.loan.findMany({ where: { organizationId, active: true }, orderBy: { dueDate: "asc" } }),
    prisma.expense.findMany({
      where: { organizationId, paidAt: null, dueDate: { gte: now, lte: addMonths(now, 1) } },
      include: { category: true },
      orderBy: { dueDate: "asc" },
      take: 8
    }),
    prisma.aIRecommendation.findMany({
      where: { organizationId, status: "OPEN" },
      orderBy: { createdAt: "desc" },
      take: 5
    })
  ]);

  const availableCash = bankAccounts.reduce((sum, account) => sum + toNumber(account.currentBalance), 0);
  const employmentForecasts = employmentIncomes.map((income) => automaticEmploymentMonthForecast({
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
  }, now));
  const employmentMonthly = employmentForecasts.reduce((sum, forecast) => sum + forecast.monthlyGross, 0);
  const cleaningMonthly = officeClients.reduce((sum, office) => {
    return sum + officeRevenueForecast(toNumber(office.dailyRate), office.serviceDays.length).monthlyRevenue;
  }, 0);
  const monthlyIncome = employmentMonthly + cleaningMonthly;
  const monthlyExpenses = expenses
    .filter((item) => {
      const date = item.dueDate ?? item.createdAt;
      return isWithinInterval(date, { start: monthStart, end: monthEnd });
    })
    .reduce((sum, item) => sum + toNumber(item.amount), 0);
  const totalCardDebt = creditCards.reduce((sum, card) => sum + toNumber(card.currentBalance), 0);
  const totalLoanDebt = loans.reduce((sum, loan) => sum + toNumber(loan.balance), 0);
  const totalDebt = totalCardDebt + totalLoanDebt;
  const totalCreditLimit = creditCards.reduce((sum, card) => sum + toNumber(card.creditLimit), 0);
  const utilization = creditUtilization(totalCardDebt, totalCreditLimit);
  const monthlyDebtInterest =
    creditCards.reduce((sum, card) => sum + monthlyInterest(toNumber(card.currentBalance), toNumber(card.apr)), 0) +
    loans.reduce((sum, loan) => sum + monthlyInterest(toNumber(loan.balance), toNumber(loan.interestRate)), 0);
  const monthlySavingsRate = savingsRate(monthlyIncome, monthlyExpenses);

  const months = Array.from({ length: 6 }, (_, index) => startOfCurrentMonth(subMonths(now, 5 - index)));
  const incomeExpense = months.map((month) => {
    const start = startOfCurrentMonth(month);
    const end = endOfCurrentMonth(month);
    const income =
      paychecks
        .filter((item) => isWithinInterval(item.payDate, { start, end }))
        .reduce((sum, item) => sum + toNumber(item.netAmount ?? item.grossAmount), 0) +
      officeRevenue
        .filter((item) => isWithinInterval(item.serviceDate, { start, end }))
        .reduce((sum, item) => sum + toNumber(item.amount), 0);
    const expense = expenses
      .filter((item) => isWithinInterval(item.dueDate ?? item.createdAt, { start, end }))
      .reduce((sum, item) => sum + toNumber(item.amount), 0);
    return { label: format(month, "MMM"), income, expense, cash: income - expense };
  });

  const revenueByOffice = officeRevenue.reduce<Record<string, number>>((acc, item) => {
    const name = item.officeClient.name;
    acc[name] = (acc[name] ?? 0) + toNumber(item.amount);
    return acc;
  }, {});

  const expenseCategories = expenses.reduce<Record<string, number>>((acc, expense) => {
    const name = expense.category.name;
    acc[name] = (acc[name] ?? 0) + toNumber(expense.amount);
    return acc;
  }, {});

  const alerts = [
    ...expenses
      .filter((expense) => expense.dueDate && expense.dueDate < now && !expense.paidAt)
      .slice(0, 4)
      .map((expense) => ({
        severity: "critical" as const,
        title: "Overdue payment",
        body: `${expense.name} is overdue for ${formatCurrency(toNumber(expense.amount))}.`
      })),
    ...creditCards
      .filter((card) => creditUtilization(toNumber(card.currentBalance), toNumber(card.creditLimit)) >= 0.3)
      .slice(0, 4)
      .map((card) => ({
        severity: "warning" as const,
        title: "High credit utilization",
        body: `${card.cardName} is at ${Math.round(creditUtilization(toNumber(card.currentBalance), toNumber(card.creditLimit)) * 100)}% utilization.`
      })),
    ...budgets
      .filter((budget) => {
        const spent = budget.expenses.reduce((sum, expense) => sum + toNumber(expense.amount), 0);
        return spent >= toNumber(budget.limitAmount) * toNumber(budget.alertThreshold);
      })
      .map((budget) => ({
        severity: "warning" as const,
        title: "Budget warning",
        body: `${budget.name} is nearing its ${formatCurrency(toNumber(budget.limitAmount))} limit.`
      }))
  ].slice(0, 8);

  return {
    metrics: {
      availableCash,
      monthlyIncome,
      monthlyExpenses,
      netWorth: availableCash - totalDebt,
      totalDebt,
      monthlyInterest: monthlyDebtInterest,
      savingsRate: monthlySavingsRate,
      emergencyFundGoal: emergencyFundGoal(monthlyExpenses || 1),
      healthScore: healthScore({
        cash: availableCash,
        monthlyIncome,
        monthlyExpenses,
        totalDebt,
        utilization,
        savingsRate: monthlySavingsRate
      })
    },
    charts: {
      incomeExpense,
      debtTrend: months.map((month) => ({ label: format(month, "MMM"), debt: totalDebt })),
      cashFlow: incomeExpense.map((point) => ({ label: point.label, cash: point.cash })),
      revenueByOffice: Object.entries(revenueByOffice).map(([label, value]) => ({ label, value })),
      expenseCategories: Object.entries(expenseCategories).map(([label, value]) => ({ label, value }))
    },
    timeline: {
      upcomingBills: upcomingBills.map((bill) => ({
        id: bill.id,
        label: bill.name,
        amount: toNumber(bill.amount),
        date: bill.dueDate
      })),
      upcomingPaychecks: employmentIncomes.map((income, index) => ({
        id: income.id,
        label: income.employerName,
        amount: employmentForecasts[index].grossAmount,
        schedule: income.paySchedule
      }))
    },
    alerts,
    recommendations
  };
}
