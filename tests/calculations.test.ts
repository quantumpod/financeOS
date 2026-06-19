import { describe, expect, it } from "vitest";
import { formatEntityLabel } from "@/lib/action-flash";
import {
  automaticEmploymentMonthForecast,
  creditUtilization,
  employmentIncome,
  emergencyFundGoal,
  monthlyInterest,
  officePayPeriodCalculation,
  officeRevenueForecast,
  paycheckProjection,
  projectDebtFreeDate,
  rankDebts,
  savingsRate,
  semiMonthlyEmploymentPeriod,
  semiMonthlyPayPeriod,
  taxReserve
} from "@/lib/calculations";

describe("financial calculations", () => {
  it("formats audited entities for global action alerts", () => {
    expect(formatEntityLabel("EmploymentIncome")).toBe("Employment Income");
    expect(formatEntityLabel("CreditCard")).toBe("Credit Card");
  });

  it("forecasts employment income from hourly inputs", () => {
    expect(employmentIncome(25, 8, 20)).toEqual({ monthly: 4000, annual: 48000 });
  });

  it("projects paycheck taxes and net income for variable work days", () => {
    expect(paycheckProjection({
      hourlyRate: 25,
      hoursPerDay: 8,
      daysWorked: 10,
      federalIncomeTaxRate: 12,
      socialSecurityTaxRate: 6.2,
      medicareTaxRate: 1.45,
      californiaStateIncomeTaxRate: 4,
      californiaStateDiTaxRate: 1.3,
      otherDeductions: 50
    })).toEqual({
      hoursWorked: 80,
      grossAmount: 2000,
      federalIncomeTax: 240,
      socialSecurityTax: 124,
      medicareTax: 29,
      californiaStateIncomeTax: 80,
      californiaStateDiTax: 26,
      otherDeductions: 50,
      totalDeductions: 549,
      netAmount: 1451
    });
  });

  it("uses actual worked hours when they differ from scheduled days", () => {
    const projection = paycheckProjection({
      hourlyRate: 20,
      hoursPerDay: 8,
      daysWorked: 11,
      hoursWorked: 86.5,
      federalIncomeTaxRate: 0,
      socialSecurityTaxRate: 0,
      medicareTaxRate: 0,
      californiaStateIncomeTaxRate: 0,
      californiaStateDiTaxRate: 0,
      otherDeductions: 0
    });
    expect(projection.hoursWorked).toBe(86.5);
    expect(projection.grossAmount).toBe(1730);
  });

  it("automatically counts weekdays for the June 16-30 payroll period", () => {
    const period = semiMonthlyEmploymentPeriod(new Date(2026, 5, 30));
    expect(period.periodStart).toEqual(new Date(2026, 5, 16));
    expect(period.regularDays).toBe(11);

    const forecast = automaticEmploymentMonthForecast({
      hourlyRate: 25,
      hoursPerDay: 8,
      daysWorked: 10,
      paySchedule: "BIMONTHLY",
      federalIncomeTaxRate: 12,
      socialSecurityTaxRate: 6.2,
      medicareTaxRate: 1.45,
      californiaStateIncomeTaxRate: 4,
      californiaStateDiTaxRate: 1.3,
      otherDeductions: 0
    }, new Date(2026, 5, 1));
    expect(forecast.regularDays).toBe(22);
    expect(forecast.monthlyGross).toBe(4400);
  });

  it("forecasts office revenue from weekly service days", () => {
    expect(officeRevenueForecast(32, 2)).toEqual({
      weeklyRevenue: 64,
      biweeklyRevenue: 128,
      monthlyRevenue: 277.12,
      annualRevenue: 3328
    });
  });

  it("calculates 15th and 30th office pay periods with missed and made-up days", () => {
    const firstHalf = semiMonthlyPayPeriod("2026-06", "FIRST_HALF");
    const secondHalf = semiMonthlyPayPeriod("2026-06", "SECOND_HALF");
    expect(firstHalf.payDate.getDate()).toBe(15);
    expect(secondHalf.payDate.getDate()).toBe(30);

    expect(officePayPeriodCalculation({
      dailyRate: 32,
      serviceDays: ["TUESDAY", "THURSDAY"],
      periodStart: firstHalf.periodStart,
      periodEnd: firstHalf.periodEnd,
      unworkedDays: 1,
      madeUpDays: 1
    })).toEqual({ scheduledDays: 4, billableDays: 4, expectedAmount: 128 });
  });

  it("calculates utilization, interest, and savings rate", () => {
    expect(creditUtilization(1500, 5000)).toBe(0.3);
    expect(monthlyInterest(1200, 24)).toBe(24);
    expect(savingsRate(5000, 3500)).toBe(0.3);
  });

  it("orders debts by snowball and avalanche strategy", () => {
    const debts = [
      { id: "a", label: "A", balance: 5000, apr: 10, minimumPayment: 100, kind: "credit-card" as const },
      { id: "b", label: "B", balance: 1000, apr: 29, minimumPayment: 50, kind: "loan" as const }
    ];
    expect(rankDebts(debts, "SNOWBALL")[0].id).toBe("b");
    expect(rankDebts(debts, "AVALANCHE")[0].id).toBe("b");
  });

  it("projects debt payoff and emergency reserve targets", () => {
    const projection = projectDebtFreeDate([{ id: "a", label: "A", balance: 2400, apr: 0, minimumPayment: 200, kind: "loan" }]);
    expect(projection.months).toBe(12);
    expect(emergencyFundGoal(3000)).toBe(18000);
  });

  it("estimates tax reserves for mixed income", () => {
    const estimate = taxReserve({ w2Income: 50000, form1099Income: 12000, businessIncome: 8000, deductions: 5000 });
    expect(estimate.yearEndForecast).toBeGreaterThan(0);
    expect(estimate.quarterlyEstimate * 4).toBeCloseTo(estimate.yearEndForecast);
  });
});
