import { format } from "date-fns";
import { createFinancialGoal, deleteFinancialGoal, deleteFreedomScenario, getFreedomData, runFreedomScenario, updateFinancialGoal } from "@/actions/freedom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select } from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";

type Projection = {
  totalDebt: number;
  monthlyCashFlow: number;
  projectedMonthlyCashFlow: number;
  debtFreeDate: string;
  debtFreeMonths: number;
  monthsAccelerated: number;
  interestSaved: number;
  additionalMonthlyIncome: number;
  emergencyFundTarget: number;
  emergencyFundGap: number;
  emergencyFundMonthsToGoal: number | null;
};

const goalTypes = ["EMERGENCY_FUND", "DEBT_FREE", "TAX_RESERVE", "SAVINGS", "INVESTMENT", "CUSTOM"] as const;

export default async function FreedomPage() {
  const data = await getFreedomData();

  return (
    <div className="space-y-6">
      <div>
        <Badge tone="success">Financial Freedom Engine</Badge>
        <h2 className="mt-3 text-2xl font-semibold tracking-normal">Plan the path, then test it</h2>
        <p className="mt-2 text-sm text-muted-foreground">Deterministic forecasts from your income, expenses, debt, rates, and office revenue.</p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="glass-panel"><CardHeader><CardTitle>Monthly income</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{formatCurrency(data.snapshot.monthlyIncome)}</CardContent></Card>
        <Card className="glass-panel"><CardHeader><CardTitle>Monthly expenses</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{formatCurrency(data.snapshot.monthlyExpenses)}</CardContent></Card>
        <Card className="glass-panel"><CardHeader><CardTitle>Total debt</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{formatCurrency(data.baseline.totalDebt)}</CardContent></Card>
        <Card className="glass-panel"><CardHeader><CardTitle>Baseline cash flow</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{formatCurrency(data.baseline.monthlyCashFlow)}</CardContent></Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-[0.85fr_1.15fr]">
        <Card className="glass-panel">
          <CardHeader><CardTitle>Run a what-if scenario</CardTitle><CardDescription>Combine extra payments, additional workdays, and business growth.</CardDescription></CardHeader>
          <CardContent>
            <form action={runFreedomScenario} className="grid gap-4">
              <div className="grid gap-2"><Label htmlFor="scenarioName">Scenario name</Label><Input id="scenarioName" name="name" placeholder="Aggressive debt payoff" required /></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2"><Label htmlFor="extraMonthlyPayment">Extra monthly payment</Label><Input id="extraMonthlyPayment" name="extraMonthlyPayment" type="number" min="0" step="0.01" defaultValue="300" required /></div>
                <div className="grid gap-2"><Label htmlFor="extraWorkDays">Extra workdays / month</Label><Input id="extraWorkDays" name="extraWorkDays" type="number" min="0" max="31" defaultValue="0" required /></div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2"><Label htmlFor="revenueIncreasePercent">Business revenue increase %</Label><Input id="revenueIncreasePercent" name="revenueIncreasePercent" type="number" min="0" max="500" step="0.1" defaultValue="0" required /></div>
                <div className="grid gap-2"><Label htmlFor="emergencyFundMonths">Emergency fund months</Label><Input id="emergencyFundMonths" name="emergencyFundMonths" type="number" min="1" max="24" defaultValue="6" required /></div>
              </div>
              <Button type="submit">Calculate and save scenario</Button>
            </form>
          </CardContent>
        </Card>

        <Card className="glass-panel">
          <CardHeader><CardTitle>Saved scenarios</CardTitle><CardDescription>Compare acceleration, interest savings, and reserve timing.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {data.scenarios.length ? data.scenarios.map((scenario) => {
              const output = scenario.output as unknown as Projection;
              return (
                <div key={scenario.id} className="rounded-lg border p-4">
                  <div className="flex items-start justify-between gap-3"><div><p className="font-medium">{scenario.name}</p><p className="mt-1 text-sm text-muted-foreground">Debt-free {format(new Date(output.debtFreeDate), "MMM yyyy")}</p></div><form action={deleteFreedomScenario}><input type="hidden" name="id" value={scenario.id} /><Button type="submit" variant="ghost" size="sm">Remove</Button></form></div>
                  <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <div><p className="text-xs text-muted-foreground">Accelerated</p><p className="font-semibold">{output.monthsAccelerated} mo</p></div>
                    <div><p className="text-xs text-muted-foreground">Interest saved</p><p className="font-semibold">{formatCurrency(output.interestSaved)}</p></div>
                    <div><p className="text-xs text-muted-foreground">Added income</p><p className="font-semibold">{formatCurrency(output.additionalMonthlyIncome)}</p></div>
                    <div><p className="text-xs text-muted-foreground">Cash flow</p><p className="font-semibold">{formatCurrency(output.projectedMonthlyCashFlow)}</p></div>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">Emergency target {formatCurrency(output.emergencyFundTarget)} · {output.emergencyFundMonthsToGoal === null ? "No positive contribution available" : `${output.emergencyFundMonthsToGoal} months to goal`}</p>
                </div>
              );
            }) : <EmptyState title="No scenarios" body="Run a what-if calculation to save your first financial freedom projection." />}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-[0.85fr_1.15fr]">
        <Card className="glass-panel">
          <CardHeader><CardTitle>Create financial goal</CardTitle></CardHeader>
          <CardContent>
            <form action={createFinancialGoal} className="grid gap-4">
              <div className="grid gap-2"><Label htmlFor="goalName">Goal name</Label><Input id="goalName" name="name" required /></div>
              <div className="grid gap-2"><Label htmlFor="goalType">Type</Label><Select id="goalType" name="type">{goalTypes.map((type) => <option key={type} value={type}>{type.replaceAll("_", " ")}</option>)}</Select></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2"><Label htmlFor="targetAmount">Target amount</Label><Input id="targetAmount" name="targetAmount" type="number" min="0" step="0.01" required /></div>
                <div className="grid gap-2"><Label htmlFor="currentAmount">Current amount</Label><Input id="currentAmount" name="currentAmount" type="number" min="0" step="0.01" defaultValue="0" required /></div>
              </div>
              <div className="grid gap-2"><Label htmlFor="targetDate">Target date</Label><Input id="targetDate" name="targetDate" type="date" /></div>
              <Button type="submit">Save goal</Button>
            </form>
          </CardContent>
        </Card>

        <Card className="glass-panel">
          <CardHeader><CardTitle>Goals</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {data.goals.length ? data.goals.map((goal) => {
              const progress = goal.targetAmount > 0 ? Math.min(100, (goal.currentAmount / goal.targetAmount) * 100) : 0;
              return (
                <div key={goal.id} className="rounded-lg border p-4">
                  <div className="flex items-start justify-between gap-3"><div><p className="font-medium">{goal.name}</p><p className="mt-1 text-sm text-muted-foreground">{goal.type.replaceAll("_", " ")} · {formatCurrency(goal.currentAmount)} / {formatCurrency(goal.targetAmount)}</p></div><form action={deleteFinancialGoal}><input type="hidden" name="id" value={goal.id} /><Button type="submit" variant="ghost" size="sm">Remove</Button></form></div>
                  <Progress className="mt-3" value={progress} />
                  <details className="mt-4 border-t pt-3">
                    <summary className="cursor-pointer text-sm font-medium">Update goal</summary>
                    <form action={updateFinancialGoal} className="mt-3 grid gap-3 sm:grid-cols-2">
                      <input type="hidden" name="id" value={goal.id} />
                      <div className="grid gap-2 sm:col-span-2"><Label htmlFor={`goal-name-${goal.id}`}>Name</Label><Input id={`goal-name-${goal.id}`} name="name" defaultValue={goal.name} required /></div>
                      <div className="grid gap-2"><Label htmlFor={`goal-type-${goal.id}`}>Type</Label><Select id={`goal-type-${goal.id}`} name="type" defaultValue={goal.type}>{goalTypes.map((type) => <option key={type} value={type}>{type.replaceAll("_", " ")}</option>)}</Select></div>
                      <div className="grid gap-2"><Label htmlFor={`goal-date-${goal.id}`}>Target date</Label><Input id={`goal-date-${goal.id}`} name="targetDate" type="date" defaultValue={goal.targetDate ? format(goal.targetDate, "yyyy-MM-dd") : ""} /></div>
                      <div className="grid gap-2"><Label htmlFor={`goal-target-${goal.id}`}>Target amount</Label><Input id={`goal-target-${goal.id}`} name="targetAmount" type="number" min="0" step="0.01" defaultValue={goal.targetAmount} required /></div>
                      <div className="grid gap-2"><Label htmlFor={`goal-current-${goal.id}`}>Current amount</Label><Input id={`goal-current-${goal.id}`} name="currentAmount" type="number" min="0" step="0.01" defaultValue={goal.currentAmount} required /></div>
                      <Button type="submit" size="sm" className="sm:col-span-2">Save goal</Button>
                    </form>
                  </details>
                </div>
              );
            }) : <EmptyState title="No financial goals" body="Create an emergency fund, debt-free, tax reserve, or savings goal." />}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
