import { describe, expect, it } from "vitest";
import { advisorResultSchema, documentExtractionResultSchema } from "@/lib/ai-schemas";
import { financialFreedomProjection, monthlyRecurringAmount } from "@/lib/calculations";

describe("financial freedom engine", () => {
  it("combines extra work, revenue growth, and extra payments into an accelerated payoff", () => {
    const projection = financialFreedomProjection({
      monthlyIncome: 5000,
      monthlyBusinessRevenue: 1000,
      monthlyExpenses: 3000,
      currentCash: 2500,
      debts: [{ id: "card", label: "Card", balance: 10000, apr: 20, minimumPayment: 300, kind: "credit-card" }],
      extraMonthlyPayment: 300,
      extraWorkDays: 2,
      workDayIncome: 200,
      revenueIncreasePercent: 10,
      emergencyFundMonths: 6
    }, new Date("2026-06-18T12:00:00Z"));

    expect(projection.additionalMonthlyIncome).toBe(500);
    expect(projection.scenarioExtraPayment).toBe(800);
    expect(projection.monthsAccelerated).toBeGreaterThan(0);
    expect(projection.interestSaved).toBeGreaterThan(0);
    expect(projection.debtFreeDate.getTime()).toBeLessThan(projection.baselineDebtFreeDate.getTime());
  });

  it("normalizes recurring frequencies to monthly values", () => {
    expect(monthlyRecurringAmount(100, "MONTHLY")).toBe(100);
    expect(monthlyRecurringAmount(1200, "ANNUALLY")).toBe(100);
    expect(monthlyRecurringAmount(50, "BIWEEKLY")).toBeCloseTo(108.25);
  });
});

describe("structured AI contracts", () => {
  it("accepts a complete document extraction", () => {
    const result = documentExtractionResultSchema.parse({
      documentType: "bank_statement",
      summary: "One statement period",
      confidence: 0.96,
      transactions: [{ date: "2026-06-01", description: "Payroll", amount: 1200, category: "Income", confidence: 0.99, type: "INCOME" }],
      income: [{ date: "2026-06-01", description: "Payroll", amount: 1200, category: "Employment", confidence: 0.99 }],
      expenses: [],
      debts: []
    });
    expect(result.transactions[0].type).toBe("INCOME");
  });

  it("rejects advisor actions without a valid priority", () => {
    const result = advisorResultSchema.safeParse({
      title: "Debt plan",
      answer: "Prioritize the highest APR card.",
      impactCents: 25000,
      actions: [{ label: "Pay card", priority: "URGENT" }]
    });
    expect(result.success).toBe(false);
  });
});
