"use client";

import { motion } from "framer-motion";
import { AlertTriangle, Banknote, CalendarClock, CreditCard, Landmark, PiggyBank, TrendingUp, WalletCards } from "lucide-react";
import { CashFlowChart, DebtTrendChart, DistributionChart, IncomeExpenseChart } from "@/components/charts/finance-charts";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Progress } from "@/components/ui/progress";
import { formatCurrency, formatPercent } from "@/lib/utils";

type DashboardData = {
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
  charts: {
    incomeExpense: Array<{ label: string; income: number; expense: number; cash: number }>;
    debtTrend: Array<{ label: string; debt: number }>;
    cashFlow: Array<{ label: string; cash: number }>;
    revenueByOffice: Array<{ label: string; value: number }>;
    expenseCategories: Array<{ label: string; value: number }>;
  };
  timeline: {
    upcomingBills: Array<{ id: string; label: string; amount: number; date: Date | null }>;
    upcomingPaychecks: Array<{ id: string; label: string; amount: number; schedule: string }>;
  };
  alerts: Array<{ severity: "critical" | "warning"; title: string; body: string }>;
  recommendations: Array<{ id: string; title: string; body: string }>;
};

const metricCards = [
  { key: "availableCash", label: "Available Cash", icon: Banknote, tone: "text-emerald-600" },
  { key: "monthlyIncome", label: "Monthly Income", icon: TrendingUp, tone: "text-cyan-600" },
  { key: "monthlyExpenses", label: "Monthly Expenses", icon: WalletCards, tone: "text-red-600" },
  { key: "netWorth", label: "Net Worth", icon: Landmark, tone: "text-violet-600" },
  { key: "totalDebt", label: "Total Debt", icon: CreditCard, tone: "text-amber-600" },
  { key: "monthlyInterest", label: "Monthly Interest", icon: AlertTriangle, tone: "text-orange-600" },
  { key: "savingsRate", label: "Savings Rate", icon: PiggyBank, tone: "text-emerald-600" },
  { key: "healthScore", label: "Health Score", icon: CalendarClock, tone: "text-cyan-600" }
] as const;

export function DashboardView({ data }: { data: DashboardData }) {
  const hasIncomeExpense = data.charts.incomeExpense.some((point) => point.income || point.expense);
  const hasDistribution = data.charts.revenueByOffice.length > 0 || data.charts.expenseCategories.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <Badge tone="info">Executive dashboard</Badge>
          <h2 className="mt-3 text-2xl font-semibold tracking-normal md:text-3xl">Operating view</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Cash position, income, debt, taxes, schedules, and alerts in one tenant-isolated workspace.
          </p>
        </div>
        <div className="w-full rounded-lg border bg-card p-4 md:w-72">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-medium">Financial health</span>
            <span>{data.metrics.healthScore}/100</span>
          </div>
          <Progress value={data.metrics.healthScore} />
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metricCards.map((metric, index) => {
          const Icon = metric.icon;
          const value = data.metrics[metric.key];
          const rendered =
            metric.key === "savingsRate"
              ? formatPercent(value)
              : metric.key === "healthScore"
                ? `${value}/100`
                : formatCurrency(value);
          return (
            <motion.div key={metric.key} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }}>
              <Card className="glass-panel">
                <CardHeader className="flex-row items-center justify-between space-y-0">
                  <CardTitle className="text-sm font-medium text-muted-foreground">{metric.label}</CardTitle>
                  <Icon className={`h-4 w-4 ${metric.tone}`} />
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-semibold tracking-normal">{rendered}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Income vs Expense</CardTitle>
            <CardDescription>Six-month operating comparison from paychecks, business revenue, and expenses.</CardDescription>
          </CardHeader>
          <CardContent>{hasIncomeExpense ? <IncomeExpenseChart data={data.charts.incomeExpense} /> : <EmptyState title="No cash activity yet" body="Add income, office revenue, and expenses to populate this chart." />}</CardContent>
        </Card>

        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Cash Flow</CardTitle>
            <CardDescription>Net movement after recorded income and expenses.</CardDescription>
          </CardHeader>
          <CardContent>{hasIncomeExpense ? <CashFlowChart data={data.charts.cashFlow} /> : <EmptyState title="No cash flow yet" body="Cash flow appears after financial records are entered." />}</CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Debt Trends</CardTitle>
            <CardDescription>Current debt snapshot across cards and loans.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.metrics.totalDebt > 0 ? <DebtTrendChart data={data.charts.debtTrend} /> : <EmptyState title="No active debt" body="Add credit cards or loans to calculate strategy and payoff forecasts." />}
          </CardContent>
        </Card>
        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Revenue by Office</CardTitle>
            <CardDescription>Office Cleaning Operations revenue allocation.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.charts.revenueByOffice.length ? <DistributionChart data={data.charts.revenueByOffice} name="Revenue" /> : <EmptyState title="No office revenue" body="Record service revenue for each office to see the mix." />}
          </CardContent>
        </Card>
        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Expense Categories</CardTitle>
            <CardDescription>Spending grouped by operational category.</CardDescription>
          </CardHeader>
          <CardContent>
            {hasDistribution && data.charts.expenseCategories.length ? <DistributionChart data={data.charts.expenseCategories} name="Expenses" /> : <EmptyState title="No expenses" body="Track recurring and one-time expenses to monitor budget risk." />}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Upcoming Payments</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.timeline.upcomingBills.length ? (
              data.timeline.upcomingBills.map((bill) => (
                <div key={bill.id} className="flex items-center justify-between rounded-md border p-3 text-sm">
                  <span>{bill.label}</span>
                  <span className="font-medium">{formatCurrency(bill.amount)}</span>
                </div>
              ))
            ) : (
              <EmptyState title="No upcoming bills" body="Expenses with due dates appear here." />
            )}
          </CardContent>
        </Card>
        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Upcoming Paychecks</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.timeline.upcomingPaychecks.length ? (
              data.timeline.upcomingPaychecks.map((paycheck) => (
                <div key={paycheck.id} className="flex items-center justify-between rounded-md border p-3 text-sm">
                  <span>{paycheck.label}</span>
                  <span className="font-medium">{formatCurrency(paycheck.amount)}</span>
                </div>
              ))
            ) : (
              <EmptyState title="No employment income" body="Add a primary employment record to forecast paycheck timing." />
            )}
          </CardContent>
        </Card>
        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Alerts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.alerts.length ? (
              data.alerts.map((alert, index) => (
                <div key={`${alert.title}-${index}`} className="rounded-md border p-3">
                  <Badge tone={alert.severity === "critical" ? "danger" : "warning"}>{alert.title}</Badge>
                  <p className="mt-2 text-sm text-muted-foreground">{alert.body}</p>
                </div>
              ))
            ) : (
              <EmptyState title="No active alerts" body="Budget warnings, overdue bills, and utilization risks appear here." />
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
