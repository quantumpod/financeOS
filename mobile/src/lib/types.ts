export type DashboardData = {
  metrics: {
    availableCash: number;
    monthlyIncome: number;
    monthlyExpenses: number;
    netWorth: number;
    totalDebt: number;
    monthlyInterest: number;
    savingsRate: number;
    emergencyFundGoal: number;
    healthScore: number;
  };
  timeline: {
    upcomingBills: Array<{ id: string; label: string; amount: number; date: string | null }>;
    upcomingPaychecks: Array<{ id: string; label: string; amount: number; schedule: string }>;
  };
  alerts: Array<{ severity: "critical" | "warning"; title: string; body: string }>;
  recommendations: Array<{ id: string; title: string; summary: string; priority: string }>;
};

export type ExpensePayload = {
  clientMutationId: string;
  name: string;
  categoryId: string;
  amount: string;
  kind: "ONE_TIME" | "RECURRING";
  frequency: "NONE" | "DAILY" | "WEEKLY" | "BIWEEKLY" | "MONTHLY" | "QUARTERLY" | "ANNUALLY";
  dueDate?: string;
  merchant?: string;
  notes?: string;
};

export type ExpenseData = {
  categories: Array<{ id: string; name: string; color: string | null }>;
  expenses: Array<Omit<ExpensePayload, "clientMutationId"> & { clientMutationId: string | null; id: string; amount: number; paidAt: string | null; dueDate: string | null; category: { id: string; name: string } }>;
  budgets: Array<{ id: string; name: string; limitAmount: number; spent: number; alertThreshold: number }>;
};

export type DebtData = {
  cards: Array<{ id: string; cardName: string; currentBalance: number; creditLimit: number; apr: number; minimumPayment: number; utilization: number; monthlyInterest: number }>;
  loans: Array<{ id: string; provider: string; customLender: string | null; balance: number; interestRate: number; monthlyPayment: number; monthlyInterest: number }>;
};

export type BankingData = {
  accounts: Array<{
    id: string;
    name: string;
    institution: string | null;
    accountType: string;
    currentBalance: number;
    availableBalance: number | null;
    transactions: Array<{ id: string; description: string; amount: number; postedAt: string; category: string | null }>;
  }>;
  plaidConnections: Array<{ id: string; institutionName: string | null; lastSyncedAt: string | null; _count: { bankAccounts: number } }>;
};

export type FreedomData = {
  snapshot: {
    monthlyIncome: number;
    monthlyExpenses: number;
    currentCash: number;
    debts: Array<{ id: string; label: string; balance: number; apr: number; minimumPayment: number }>;
  };
  baseline: {
    monthlyCashFlow: number;
    totalDebt: number;
    debtFreeDate: string;
    baselineDebtFreeDate: string;
    baselineDebtFreeMonths: number;
    debtFreeMonths: number;
    emergencyFundTarget: number;
    emergencyFundGap: number;
    emergencyFundMonthsToGoal: number | null;
    monthsAccelerated: number;
  };
  goals: Array<{ id: string; name: string; type: string; targetAmount: number; currentAmount: number; targetDate: string | null }>;
};
