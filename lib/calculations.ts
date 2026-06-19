export type DebtInput = {
  id: string;
  label: string;
  balance: number;
  apr: number;
  minimumPayment: number;
  kind: "credit-card" | "loan";
};

export type OfficeFrequencyValue = "DAILY" | "WEEKLY" | "BIWEEKLY" | "MONTHLY" | "CUSTOM";

export type OfficeWeekday = "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY" | "SUNDAY";
export type SemiMonthlyPeriod = "FIRST_HALF" | "SECOND_HALF";

export function officeRevenueForecast(dailyRate: number, serviceDays: number) {
  const weeklyRevenue = dailyRate * Math.max(serviceDays, 1);

  return {
    weeklyRevenue,
    biweeklyRevenue: weeklyRevenue * 2,
    monthlyRevenue: weeklyRevenue * 4.33,
    annualRevenue: weeklyRevenue * 52
  };
}

export function semiMonthlyPayPeriod(month: string, period: SemiMonthlyPeriod) {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) throw new Error("Invalid pay-period month");

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  const firstHalf = period === "FIRST_HALF";

  return {
    periodStart: new Date(year, monthIndex, firstHalf ? 1 : 16),
    periodEnd: new Date(year, monthIndex, firstHalf ? 15 : lastDay, 23, 59, 59, 999),
    payDate: new Date(year, monthIndex, firstHalf ? 15 : Math.min(30, lastDay))
  };
}

export function officePayPeriodCalculation(input: {
  dailyRate: number;
  serviceDays: OfficeWeekday[];
  periodStart: Date;
  periodEnd: Date;
  unworkedDays: number;
  madeUpDays: number;
}) {
  const weekdays: OfficeWeekday[] = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
  let scheduledDays = 0;
  const cursor = new Date(input.periodStart.getFullYear(), input.periodStart.getMonth(), input.periodStart.getDate());

  while (cursor <= input.periodEnd) {
    if (input.serviceDays.includes(weekdays[cursor.getDay()])) scheduledDays += 1;
    cursor.setDate(cursor.getDate() + 1);
  }

  const billableDays = Math.max(0, scheduledDays - input.unworkedDays + input.madeUpDays);
  return {
    scheduledDays,
    billableDays,
    expectedAmount: billableDays * input.dailyRate
  };
}

export function nextPaycheckDate(schedule: "FIFTEENTH" | "THIRTIETH" | "BIMONTHLY" | "MONTHLY" | "WEEKLY" | "BIWEEKLY" | "CUSTOM", from = new Date()) {
  const year = from.getFullYear();
  const month = from.getMonth();
  const day = from.getDate();

  if (schedule === "FIFTEENTH" || schedule === "BIMONTHLY") {
    if (day < 15) return new Date(year, month, 15);
    return new Date(year, month, 30);
  }

  if (schedule === "THIRTIETH" || schedule === "MONTHLY") {
    if (day < 30) return new Date(year, month, 30);
    return new Date(year, month + 1, 30);
  }

  const days = schedule === "BIWEEKLY" ? 14 : 7;
  const next = new Date(from);
  next.setDate(from.getDate() + days);
  return next;
}

export function employmentIncome(hourlyRate: number, hoursPerDay: number, daysWorked: number) {
  const monthly = hourlyRate * hoursPerDay * daysWorked;
  return {
    monthly,
    annual: monthly * 12
  };
}

export type PayScheduleValue = "FIFTEENTH" | "THIRTIETH" | "BIMONTHLY" | "WEEKLY" | "BIWEEKLY" | "MONTHLY" | "CUSTOM";

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

export function paycheckProjection(input: {
  hourlyRate: number;
  hoursPerDay: number;
  daysWorked: number;
  hoursWorked?: number;
  federalIncomeTaxRate: number;
  socialSecurityTaxRate: number;
  medicareTaxRate: number;
  californiaStateIncomeTaxRate: number;
  californiaStateDiTaxRate: number;
  otherDeductions: number;
}) {
  const hoursWorked = input.hoursWorked ?? input.hoursPerDay * input.daysWorked;
  const grossAmount = roundMoney(input.hourlyRate * hoursWorked);
  const federalIncomeTax = roundMoney(grossAmount * input.federalIncomeTaxRate / 100);
  const socialSecurityTax = roundMoney(grossAmount * input.socialSecurityTaxRate / 100);
  const medicareTax = roundMoney(grossAmount * input.medicareTaxRate / 100);
  const californiaStateIncomeTax = roundMoney(grossAmount * input.californiaStateIncomeTaxRate / 100);
  const californiaStateDiTax = roundMoney(grossAmount * input.californiaStateDiTaxRate / 100);
  const totalDeductions = roundMoney(
    federalIncomeTax + socialSecurityTax + medicareTax + californiaStateIncomeTax + californiaStateDiTax + input.otherDeductions
  );

  return {
    hoursWorked,
    grossAmount,
    federalIncomeTax,
    socialSecurityTax,
    medicareTax,
    californiaStateIncomeTax,
    californiaStateDiTax,
    otherDeductions: input.otherDeductions,
    totalDeductions,
    netAmount: roundMoney(Math.max(0, grossAmount - totalDeductions))
  };
}

export function countWeekdays(periodStart: Date, periodEnd: Date) {
  let weekdays = 0;
  const cursor = new Date(periodStart.getFullYear(), periodStart.getMonth(), periodStart.getDate());
  const end = new Date(periodEnd.getFullYear(), periodEnd.getMonth(), periodEnd.getDate());

  while (cursor <= end) {
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) weekdays += 1;
    cursor.setDate(cursor.getDate() + 1);
  }

  return weekdays;
}

export function semiMonthlyEmploymentPeriod(payDate: Date) {
  const year = payDate.getFullYear();
  const month = payDate.getMonth();
  const lastDay = new Date(year, month + 1, 0).getDate();
  const secondHalf = payDate.getDate() > 15;
  const endDay = secondHalf ? Math.min(30, lastDay) : 15;
  const periodStart = new Date(year, month, secondHalf ? 16 : 1);
  const periodEnd = new Date(year, month, endDay, 23, 59, 59, 999);

  return {
    payDate: new Date(year, month, endDay),
    periodStart,
    periodEnd,
    regularDays: countWeekdays(periodStart, periodEnd)
  };
}

export function semiMonthlyEmploymentPeriodsForMonth(month: Date) {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  return [
    semiMonthlyEmploymentPeriod(new Date(year, monthIndex, 15)),
    semiMonthlyEmploymentPeriod(new Date(year, monthIndex, Math.min(30, lastDay)))
  ];
}

export function upcomingSemiMonthlyEmploymentPeriods(from = new Date(), count = 6) {
  const periods: ReturnType<typeof semiMonthlyEmploymentPeriod>[] = [];
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  let month = new Date(from.getFullYear(), from.getMonth(), 1);

  while (periods.length < count) {
    for (const period of semiMonthlyEmploymentPeriodsForMonth(month)) {
      if (period.payDate >= today && periods.length < count) periods.push(period);
    }
    month = new Date(month.getFullYear(), month.getMonth() + 1, 1);
  }

  return periods;
}

export function employmentPayForecast(input: {
  hourlyRate: number;
  hoursPerDay: number;
  daysWorked: number;
  paySchedule: PayScheduleValue;
  federalIncomeTaxRate: number;
  socialSecurityTaxRate: number;
  medicareTaxRate: number;
  californiaStateIncomeTaxRate: number;
  californiaStateDiTaxRate: number;
  otherDeductions: number;
}) {
  const paycheck = paycheckProjection(input);
  const paychecksPerYear = input.paySchedule === "WEEKLY"
    ? 52
    : input.paySchedule === "BIWEEKLY"
      ? 26
      : input.paySchedule === "BIMONTHLY"
        ? 24
        : 12;

  return {
    ...paycheck,
    regularDays: input.daysWorked * paychecksPerYear / 12,
    paychecksPerYear,
    monthlyGross: roundMoney(paycheck.grossAmount * paychecksPerYear / 12),
    monthlyTaxes: roundMoney(paycheck.totalDeductions * paychecksPerYear / 12),
    monthlyNet: roundMoney(paycheck.netAmount * paychecksPerYear / 12),
    annualGross: roundMoney(paycheck.grossAmount * paychecksPerYear),
    annualNet: roundMoney(paycheck.netAmount * paychecksPerYear)
  };
}

export function automaticEmploymentMonthForecast(
  input: Parameters<typeof employmentPayForecast>[0],
  month = new Date()
) {
  const automaticPeriods = input.paySchedule === "BIMONTHLY"
    ? semiMonthlyEmploymentPeriodsForMonth(month)
    : input.paySchedule === "FIFTEENTH"
      ? semiMonthlyEmploymentPeriodsForMonth(month).slice(0, 1)
      : input.paySchedule === "THIRTIETH"
        ? semiMonthlyEmploymentPeriodsForMonth(month).slice(1)
        : [];
  if (!automaticPeriods.length) return employmentPayForecast(input);

  const checks = automaticPeriods.map((period) => paycheckProjection({
    ...input,
    daysWorked: period.regularDays
  }));
  const monthlyGross = roundMoney(checks.reduce((sum, check) => sum + check.grossAmount, 0));
  const monthlyTaxes = roundMoney(checks.reduce((sum, check) => sum + check.totalDeductions, 0));
  const monthlyNet = roundMoney(checks.reduce((sum, check) => sum + check.netAmount, 0));

  return {
    ...checks[0],
    regularDays: automaticPeriods.reduce((sum, period) => sum + period.regularDays, 0),
    paychecksPerYear: automaticPeriods.length * 12,
    monthlyGross,
    monthlyTaxes,
    monthlyNet,
    annualGross: roundMoney(monthlyGross * 12),
    annualNet: roundMoney(monthlyNet * 12)
  };
}

export function creditUtilization(balance: number, limit: number) {
  if (limit <= 0) return 0;
  return balance / limit;
}

export function monthlyInterest(balance: number, apr: number) {
  return balance * (apr / 100 / 12);
}

export function savingsRate(income: number, expenses: number) {
  if (income <= 0) return 0;
  return Math.max(0, (income - expenses) / income);
}

export function healthScore(input: {
  cash: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  totalDebt: number;
  utilization: number;
  savingsRate: number;
}) {
  const runwayMonths = input.monthlyExpenses > 0 ? input.cash / input.monthlyExpenses : 6;
  const runwayScore = Math.min(25, runwayMonths * 4);
  const savingsScore = Math.min(25, input.savingsRate * 100);
  const utilizationScore = Math.max(0, 25 - input.utilization * 50);
  const debtScore = input.monthlyIncome > 0 ? Math.max(0, 25 - (input.totalDebt / input.monthlyIncome) * 2) : 0;
  return Math.round(Math.max(0, Math.min(100, runwayScore + savingsScore + utilizationScore + debtScore)));
}

export function rankDebts(debts: DebtInput[], strategy: "SNOWBALL" | "AVALANCHE") {
  return [...debts].sort((left, right) => {
    if (strategy === "SNOWBALL") return left.balance - right.balance;
    return right.apr - left.apr;
  });
}

export function projectDebtFreeDate(debts: DebtInput[], extraPayment = 0, now = new Date()) {
  const totalDebt = debts.reduce((sum, debt) => sum + debt.balance, 0);
  const monthlyPayment = debts.reduce((sum, debt) => sum + Math.max(debt.minimumPayment, 0), 0) + extraPayment;

  if (totalDebt <= 0 || monthlyPayment <= 0) {
    return { months: 0, date: now, interestPaid: 0 };
  }

  const weightedApr =
    debts.reduce((sum, debt) => sum + debt.balance * (debt.apr / 100), 0) / Math.max(totalDebt, 1);
  const monthlyRate = weightedApr / 12;
  const months = monthlyRate > 0
    ? Math.ceil(-Math.log(1 - (monthlyRate * totalDebt) / monthlyPayment) / Math.log(1 + monthlyRate))
    : Math.ceil(totalDebt / monthlyPayment);
  const safeMonths = Number.isFinite(months) && months > 0 ? Math.min(months, 600) : 600;
  const date = new Date(now);
  date.setMonth(date.getMonth() + safeMonths);
  return {
    months: safeMonths,
    date,
    interestPaid: Math.max(0, monthlyPayment * safeMonths - totalDebt)
  };
}

export function emergencyFundGoal(monthlyExpenses: number, months = 6) {
  return monthlyExpenses * months;
}

export type FreedomScenarioInput = {
  monthlyIncome: number;
  monthlyBusinessRevenue: number;
  monthlyExpenses: number;
  currentCash: number;
  debts: DebtInput[];
  extraMonthlyPayment: number;
  extraWorkDays: number;
  workDayIncome: number;
  revenueIncreasePercent: number;
  emergencyFundMonths: number;
};

export function financialFreedomProjection(input: FreedomScenarioInput, now = new Date()) {
  const totalDebt = input.debts.reduce((sum, debt) => sum + debt.balance, 0);
  const minimumDebtPayments = input.debts.reduce((sum, debt) => sum + debt.minimumPayment, 0);
  const extraWorkIncome = input.extraWorkDays * input.workDayIncome;
  const additionalBusinessRevenue = input.monthlyBusinessRevenue * (input.revenueIncreasePercent / 100);
  const additionalMonthlyIncome = extraWorkIncome + additionalBusinessRevenue;
  const scenarioExtraPayment = input.extraMonthlyPayment + additionalMonthlyIncome;
  const baseline = projectDebtFreeDate(input.debts, 0, now);
  const scenario = projectDebtFreeDate(input.debts, scenarioExtraPayment, now);
  const emergencyTarget = emergencyFundGoal(input.monthlyExpenses, input.emergencyFundMonths);
  const monthlyCashFlow = input.monthlyIncome - input.monthlyExpenses - minimumDebtPayments;
  const scenarioCashFlow = input.monthlyIncome + additionalMonthlyIncome - input.monthlyExpenses - minimumDebtPayments - input.extraMonthlyPayment;
  const emergencyGap = Math.max(0, emergencyTarget - input.currentCash);
  const emergencyContribution = Math.max(0, scenarioCashFlow);
  const emergencyFundMonthsToGoal = emergencyGap <= 0
    ? 0
    : emergencyContribution > 0
      ? Math.ceil(emergencyGap / emergencyContribution)
      : null;

  return {
    totalDebt,
    minimumDebtPayments,
    monthlyCashFlow,
    additionalMonthlyIncome,
    extraWorkIncome,
    additionalBusinessRevenue,
    scenarioExtraPayment,
    projectedMonthlyCashFlow: scenarioCashFlow,
    baselineDebtFreeDate: baseline.date,
    baselineDebtFreeMonths: baseline.months,
    debtFreeDate: scenario.date,
    debtFreeMonths: scenario.months,
    monthsAccelerated: Math.max(0, baseline.months - scenario.months),
    baselineInterest: baseline.interestPaid,
    projectedInterest: scenario.interestPaid,
    interestSaved: Math.max(0, baseline.interestPaid - scenario.interestPaid),
    emergencyFundTarget: emergencyTarget,
    emergencyFundGap: emergencyGap,
    emergencyFundMonthsToGoal
  };
}

export function monthlyRecurringAmount(amount: number, frequency: "NONE" | "DAILY" | "WEEKLY" | "BIWEEKLY" | "MONTHLY" | "QUARTERLY" | "ANNUALLY") {
  switch (frequency) {
    case "DAILY": return amount * 30.42;
    case "WEEKLY": return amount * 4.33;
    case "BIWEEKLY": return amount * 2.165;
    case "QUARTERLY": return amount / 3;
    case "ANNUALLY": return amount / 12;
    default: return amount;
  }
}

export function taxReserve(input: {
  w2Income: number;
  form1099Income: number;
  businessIncome: number;
  deductions: number;
}) {
  const taxableBusiness = Math.max(0, input.form1099Income + input.businessIncome - input.deductions);
  const federalTax = Math.max(0, input.w2Income + taxableBusiness) * 0.12;
  const californiaTax = Math.max(0, input.w2Income + taxableBusiness) * 0.06;
  const selfEmploymentTax = taxableBusiness * 0.153;
  const annual = federalTax + californiaTax + selfEmploymentTax;
  return {
    federalTax,
    californiaTax,
    selfEmploymentTax,
    monthlyReserve: annual / 12,
    quarterlyEstimate: annual / 4,
    yearEndForecast: annual
  };
}
