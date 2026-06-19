import { describe, expect, it } from "vitest";
import {
  bankTransactionUpdateSchema,
  budgetSchema,
  creditCardUpdateSchema,
  employmentPaySettingsSchema,
  expenseSchema,
  officeClientUpdateSchema
} from "@/lib/validations";

describe("financial mutation validation", () => {
  it("coerces a complete employment edit and retains identity fields", () => {
    const parsed = employmentPaySettingsSchema.parse({
      id: "employment_1",
      employerName: "Acme Services",
      hourlyRate: "28.50",
      hoursPerDay: "8",
      paymentMethod: "DIRECT_DEPOSIT",
      paySchedule: "BIMONTHLY",
      federalIncomeTaxRate: "12",
      socialSecurityTaxRate: "6.2",
      medicareTaxRate: "1.45",
      californiaStateIncomeTaxRate: "4",
      californiaStateDiTaxRate: "1.3",
      otherDeductions: "25",
      notes: "Primary job"
    });
    expect(parsed.hourlyRate).toBe(28.5);
    expect(parsed.employerName).toBe("Acme Services");
  });

  it("rejects budgets whose end date precedes the start date", () => {
    const result = budgetSchema.safeParse({
      name: "Monthly operating budget",
      limitAmount: "1000",
      periodStart: "2026-06-30",
      periodEnd: "2026-06-01",
      alertThreshold: "0.85"
    });
    expect(result.success).toBe(false);
  });

  it("requires at least one service day for office edits", () => {
    const result = officeClientUpdateSchema.safeParse({
      id: "office_1",
      name: "Whittier Office",
      address: "123 Main St",
      dailyRate: "75",
      frequency: "WEEKLY",
      serviceDays: []
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid statement dates and APR values", () => {
    const result = creditCardUpdateSchema.safeParse({
      id: "card_1",
      bank: "Bank",
      cardName: "Rewards",
      apr: "101",
      creditLimit: "5000",
      currentBalance: "1000",
      minimumPayment: "50",
      dueDate: "0",
      closingDate: "40"
    });
    expect(result.success).toBe(false);
  });

  it("coerces bank transaction edits while preserving the selected account", () => {
    const parsed = bankTransactionUpdateSchema.parse({
      id: "transaction_1",
      bankAccountId: "account_1",
      amount: "42.25",
      type: "WITHDRAWAL",
      description: "Utilities",
      postedAt: "2026-06-18",
      category: "Utilities"
    });
    expect(parsed.amount).toBe(42.25);
    expect(parsed.bankAccountId).toBe("account_1");
  });

  it("accepts idempotent mobile expense payloads", () => {
    const parsed = expenseSchema.parse({
      clientMutationId: "mobile-1718750000000-abcd1234",
      name: "Office supplies",
      categoryId: "category_1",
      amount: "42.25",
      kind: "ONE_TIME",
      frequency: "NONE"
    });
    expect(parsed.clientMutationId).toBe("mobile-1718750000000-abcd1234");
    expect(parsed.amount).toBe(42.25);
  });
});
