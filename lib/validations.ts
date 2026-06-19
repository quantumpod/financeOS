import { z } from "zod";

const money = z.coerce.number().finite().min(0);
const positiveMoney = money.positive();
const dayOfMonth = z.coerce.number().int().min(1).max(31);

export const employmentSchema = z.object({
  employerName: z.string().min(2).max(120),
  hourlyRate: positiveMoney,
  hoursPerDay: z.coerce.number().min(0).max(24),
  paymentMethod: z.enum(["CASH", "CHECK", "DIRECT_DEPOSIT"]),
  paySchedule: z.enum(["FIFTEENTH", "THIRTIETH", "BIMONTHLY", "WEEKLY", "BIWEEKLY", "MONTHLY", "CUSTOM"]),
  federalIncomeTaxRate: z.coerce.number().min(0).max(100),
  socialSecurityTaxRate: z.coerce.number().min(0).max(100),
  medicareTaxRate: z.coerce.number().min(0).max(100),
  californiaStateIncomeTaxRate: z.coerce.number().min(0).max(100),
  californiaStateDiTaxRate: z.coerce.number().min(0).max(100),
  otherDeductions: money,
  notes: z.string().max(2000).optional()
});

export const paycheckProjectionSchema = z.object({
  employmentIncomeId: z.string().min(1),
  payDate: z.string().min(1),
  regularHours: z.coerce.number().min(0).max(744),
  extraHours: z.coerce.number().min(0).max(744),
  notes: z.string().max(1000).optional()
});

export const employmentPaySettingsSchema = z.object({
  id: z.string().min(1),
  employerName: z.string().min(2).max(120),
  hourlyRate: positiveMoney,
  hoursPerDay: z.coerce.number().min(0).max(24),
  paymentMethod: z.enum(["CASH", "CHECK", "DIRECT_DEPOSIT"]),
  paySchedule: z.enum(["FIFTEENTH", "THIRTIETH", "BIMONTHLY", "WEEKLY", "BIWEEKLY", "MONTHLY", "CUSTOM"]),
  federalIncomeTaxRate: z.coerce.number().min(0).max(100),
  socialSecurityTaxRate: z.coerce.number().min(0).max(100),
  medicareTaxRate: z.coerce.number().min(0).max(100),
  californiaStateIncomeTaxRate: z.coerce.number().min(0).max(100),
  californiaStateDiTaxRate: z.coerce.number().min(0).max(100),
  otherDeductions: money,
  notes: z.string().max(2000).optional()
});

export const officeClientSchema = z.object({
  name: z.string().min(2).max(140),
  address: z.string().min(2).max(240),
  dailyRate: positiveMoney,
  frequency: z.enum(["DAILY", "WEEKLY", "BIWEEKLY", "MONTHLY", "CUSTOM"]),
  serviceDays: z.array(z.enum(["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"])).min(1),
  notes: z.string().max(2000).optional()
});

export const officePayPeriodSchema = z.object({
  officeClientId: z.string().min(1),
  month: z.string().regex(/^\d{4}-\d{2}$/),
  period: z.enum(["FIRST_HALF", "SECOND_HALF"]),
  unworkedDays: z.coerce.number().int().min(0).max(31),
  madeUpDays: z.coerce.number().int().min(0).max(31),
  notes: z.string().max(1000).optional()
});

export const expenseSchema = z.object({
  clientMutationId: z.string().min(8).max(128).optional(),
  name: z.string().min(2).max(140),
  categoryId: z.string().min(1),
  amount: positiveMoney,
  kind: z.enum(["ONE_TIME", "RECURRING"]),
  frequency: z.enum(["NONE", "DAILY", "WEEKLY", "BIWEEKLY", "MONTHLY", "QUARTERLY", "ANNUALLY"]),
  dueDate: z.string().optional(),
  paidAt: z.string().optional(),
  merchant: z.string().max(140).optional(),
  notes: z.string().max(2000).optional()
});

export const budgetSchema = z.object({
  name: z.string().min(2).max(140),
  categoryId: z.string().optional(),
  limitAmount: positiveMoney,
  periodStart: z.string().min(1),
  periodEnd: z.string().min(1),
  alertThreshold: z.coerce.number().min(0.1).max(1)
}).refine((budget) => budget.periodEnd >= budget.periodStart, {
  message: "Budget end date must be on or after its start date.",
  path: ["periodEnd"]
});

export const expenseUpdateSchema = expenseSchema.extend({ id: z.string().min(1) });
export const budgetUpdateSchema = budgetSchema.and(z.object({ id: z.string().min(1) }));

export const creditCardSchema = z.object({
  bank: z.string().min(2).max(120),
  cardName: z.string().min(2).max(120),
  apr: z.coerce.number().min(0).max(99),
  creditLimit: positiveMoney,
  currentBalance: money,
  minimumPayment: money,
  dueDate: dayOfMonth,
  closingDate: dayOfMonth
});

export const loanSchema = z.object({
  provider: z.enum(["KLARNA", "AFTERPAY", "AFFIRM", "ZIP", "KLOVER", "DAVE", "EARNIN", "MONEYLION", "CUSTOM"]),
  customLender: z.string().max(120).optional(),
  balance: positiveMoney,
  interestRate: z.coerce.number().min(0).max(99),
  monthlyPayment: money,
  dueDate: dayOfMonth,
  remainingPayments: z.coerce.number().int().min(0).max(600),
  notes: z.string().max(2000).optional()
});

export const bankAccountSchema = z.object({
  name: z.string().min(2).max(120),
  institution: z.string().max(120).optional(),
  accountType: z.enum(["CHECKING", "SAVINGS", "BUSINESS", "CREDIT", "OTHER"]),
  currentBalance: money,
  availableBalance: money.optional()
});

export const bankTransactionSchema = z.object({
  bankAccountId: z.string().min(1),
  amount: z.coerce.number().finite(),
  type: z.enum(["DEPOSIT", "WITHDRAWAL", "TRANSFER", "FEE", "INTEREST"]),
  description: z.string().min(2).max(240),
  postedAt: z.string().min(1),
  category: z.string().max(120).optional()
});

export const officeClientUpdateSchema = officeClientSchema.extend({ id: z.string().min(1) });
export const creditCardUpdateSchema = creditCardSchema.extend({ id: z.string().min(1) });
export const loanUpdateSchema = loanSchema.extend({ id: z.string().min(1) });
export const bankAccountUpdateSchema = bankAccountSchema.extend({ id: z.string().min(1) });
export const bankTransactionUpdateSchema = bankTransactionSchema.extend({ id: z.string().min(1) });

export const taxRecordSchema = z.object({
  type: z.enum(["W2", "FORM_1099", "BUSINESS_INCOME", "DEDUCTION", "ESTIMATED_PAYMENT", "OTHER"]),
  description: z.string().min(2).max(240),
  amount: z.coerce.number().finite(),
  taxYear: z.coerce.number().int().min(2020).max(2100),
  recordedAt: z.string().min(1)
});

export const advisorQuestionSchema = z.object({
  conversationId: z.string().optional(),
  question: z.string().min(5).max(2000)
});

export const financialGoalSchema = z.object({
  type: z.enum(["EMERGENCY_FUND", "DEBT_FREE", "TAX_RESERVE", "SAVINGS", "INVESTMENT", "CUSTOM"]),
  name: z.string().min(2).max(140),
  targetAmount: positiveMoney,
  currentAmount: money,
  targetDate: z.string().optional()
});

export const freedomScenarioSchema = z.object({
  name: z.string().min(2).max(140),
  extraMonthlyPayment: money,
  extraWorkDays: z.coerce.number().int().min(0).max(31),
  revenueIncreasePercent: z.coerce.number().min(0).max(500),
  emergencyFundMonths: z.coerce.number().int().min(1).max(24)
});
