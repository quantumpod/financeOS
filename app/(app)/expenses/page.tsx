import { format } from "date-fns";
import { createBudget, createExpense, deleteBudget, deleteExpense, getExpenseData, updateBudget, updateExpense } from "@/actions/expenses";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency } from "@/lib/utils";

export default async function ExpensesPage() {
  const data = await getExpenseData();
  const totalExpenses = data.expenses.reduce((sum, expense) => sum + expense.amount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-normal">Expense Management</h2>
        <p className="mt-2 text-sm text-muted-foreground">Track recurring and one-time expenses, budgets, categories, and alerts.</p>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        <Card className="glass-panel"><CardHeader><CardTitle>Total tracked</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{formatCurrency(totalExpenses)}</CardContent></Card>
        <Card className="glass-panel"><CardHeader><CardTitle>Budgets</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{data.budgets.length}</CardContent></Card>
        <Card className="glass-panel"><CardHeader><CardTitle>Categories</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{data.categories.length}</CardContent></Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-[0.85fr_1.15fr]">
        <div className="grid gap-4">
          <Card className="glass-panel">
            <CardHeader>
              <CardTitle>Add expense</CardTitle>
              <CardDescription>Supports recurring expenses, one-time expenses, and due-date alerts.</CardDescription>
            </CardHeader>
            <CardContent>
              <form action={createExpense} className="grid gap-4">
                <div className="grid gap-2"><Label htmlFor="name">Name</Label><Input id="name" name="name" required /></div>
                <div className="grid gap-2">
                  <Label htmlFor="categoryId">Category</Label>
                  <Select id="categoryId" name="categoryId">
                    {data.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                  </Select>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-2"><Label htmlFor="amount">Amount</Label><Input id="amount" name="amount" type="number" min="0" step="0.01" required /></div>
                  <div className="grid gap-2">
                    <Label htmlFor="kind">Type</Label>
                    <Select id="kind" name="kind" defaultValue="ONE_TIME"><option value="ONE_TIME">One-time</option><option value="RECURRING">Recurring</option></Select>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label htmlFor="frequency">Frequency</Label>
                    <Select id="frequency" name="frequency" defaultValue="NONE">
                      <option value="NONE">None</option><option value="DAILY">Daily</option><option value="WEEKLY">Weekly</option><option value="BIWEEKLY">Biweekly</option><option value="MONTHLY">Monthly</option><option value="QUARTERLY">Quarterly</option><option value="ANNUALLY">Annually</option>
                    </Select>
                  </div>
                  <div className="grid gap-2"><Label htmlFor="dueDate">Due date</Label><Input id="dueDate" name="dueDate" type="date" /></div>
                </div>
                <div className="grid gap-2"><Label htmlFor="merchant">Merchant</Label><Input id="merchant" name="merchant" /></div>
                <div className="grid gap-2"><Label htmlFor="notes">Notes</Label><Textarea id="notes" name="notes" /></div>
                <Button type="submit">Save expense</Button>
              </form>
            </CardContent>
          </Card>

          <Card className="glass-panel">
            <CardHeader><CardTitle>Add budget</CardTitle></CardHeader>
            <CardContent>
              <form action={createBudget} className="grid gap-4">
                <div className="grid gap-2"><Label htmlFor="budgetName">Budget name</Label><Input id="budgetName" name="name" required /></div>
                <div className="grid gap-2">
                  <Label htmlFor="budgetCategory">Category</Label>
                  <Select id="budgetCategory" name="categoryId"><option value="">All categories</option>{data.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</Select>
                </div>
                <div className="grid gap-2"><Label htmlFor="limitAmount">Limit amount</Label><Input id="limitAmount" name="limitAmount" type="number" min="0" step="0.01" required /></div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-2"><Label htmlFor="periodStart">Start</Label><Input id="periodStart" name="periodStart" type="date" required /></div>
                  <div className="grid gap-2"><Label htmlFor="periodEnd">End</Label><Input id="periodEnd" name="periodEnd" type="date" required /></div>
                </div>
                <input type="hidden" name="alertThreshold" value="0.85" />
                <Button type="submit">Save budget</Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4">
          <Card className="glass-panel">
            <CardHeader><CardTitle>Budget tracking</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {data.budgets.length ? data.budgets.map((budget) => {
                const progress = budget.limitAmount > 0 ? (budget.spent / budget.limitAmount) * 100 : 0;
                return (
                  <div key={budget.id} className="rounded-lg border p-4">
                    <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                      <span className="font-medium">{budget.name}</span>
                      <div className="flex items-center gap-2">
                        <span>{formatCurrency(budget.spent)} / {formatCurrency(budget.limitAmount)}</span>
                        <form action={deleteBudget}><input type="hidden" name="id" value={budget.id} /><Button type="submit" variant="ghost" size="sm">Remove</Button></form>
                      </div>
                    </div>
                    <Progress value={progress} />
                    <details className="mt-4 border-t pt-3">
                      <summary className="cursor-pointer text-sm font-medium">Edit budget</summary>
                      <form action={updateBudget} className="mt-4 grid gap-3 sm:grid-cols-2">
                        <input type="hidden" name="id" value={budget.id} />
                        <div className="grid gap-2 sm:col-span-2"><Label htmlFor={`budget-name-${budget.id}`}>Name</Label><Input id={`budget-name-${budget.id}`} name="name" defaultValue={budget.name} required /></div>
                        <div className="grid gap-2 sm:col-span-2">
                          <Label htmlFor={`budget-category-${budget.id}`}>Category</Label>
                          <Select id={`budget-category-${budget.id}`} name="categoryId" defaultValue={budget.categoryId ?? ""}><option value="">All categories</option>{data.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</Select>
                        </div>
                        <div className="grid gap-2"><Label htmlFor={`budget-limit-${budget.id}`}>Limit</Label><Input id={`budget-limit-${budget.id}`} name="limitAmount" type="number" min="0" step="0.01" defaultValue={budget.limitAmount} required /></div>
                        <div className="grid gap-2"><Label htmlFor={`budget-threshold-${budget.id}`}>Alert threshold</Label><Input id={`budget-threshold-${budget.id}`} name="alertThreshold" type="number" min="0.1" max="1" step="0.05" defaultValue={budget.alertThreshold} required /></div>
                        <div className="grid gap-2"><Label htmlFor={`budget-start-${budget.id}`}>Start</Label><Input id={`budget-start-${budget.id}`} name="periodStart" type="date" defaultValue={format(budget.periodStart, "yyyy-MM-dd")} required /></div>
                        <div className="grid gap-2"><Label htmlFor={`budget-end-${budget.id}`}>End</Label><Input id={`budget-end-${budget.id}`} name="periodEnd" type="date" defaultValue={format(budget.periodEnd, "yyyy-MM-dd")} required /></div>
                        <Button type="submit" size="sm" className="sm:col-span-2">Save budget</Button>
                      </form>
                    </details>
                  </div>
                );
              }) : <EmptyState title="No budgets" body="Create budgets to receive threshold warnings." />}
            </CardContent>
          </Card>

          <Card className="glass-panel">
            <CardHeader><CardTitle>Recent expenses</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {data.expenses.length ? data.expenses.map((expense) => (
                <div key={expense.id} className="rounded-lg border p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="font-medium">{expense.name}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{expense.category.name} · {expense.kind.toLowerCase().replace("_", " ")}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold">{formatCurrency(expense.amount)}</span>
                      <form action={deleteExpense}>
                        <input type="hidden" name="id" value={expense.id} />
                        <Button type="submit" variant="ghost" size="sm">Remove</Button>
                      </form>
                    </div>
                  </div>
                  <details className="mt-4 border-t pt-3">
                    <summary className="cursor-pointer text-sm font-medium">Edit expense</summary>
                    <form action={updateExpense} className="mt-4 grid gap-3 sm:grid-cols-2">
                      <input type="hidden" name="id" value={expense.id} />
                      <div className="grid gap-2"><Label htmlFor={`expense-name-${expense.id}`}>Name</Label><Input id={`expense-name-${expense.id}`} name="name" defaultValue={expense.name} required /></div>
                      <div className="grid gap-2"><Label htmlFor={`expense-category-${expense.id}`}>Category</Label><Select id={`expense-category-${expense.id}`} name="categoryId" defaultValue={expense.categoryId}>{data.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</Select></div>
                      <div className="grid gap-2"><Label htmlFor={`expense-amount-${expense.id}`}>Amount</Label><Input id={`expense-amount-${expense.id}`} name="amount" type="number" min="0" step="0.01" defaultValue={expense.amount} required /></div>
                      <div className="grid gap-2"><Label htmlFor={`expense-kind-${expense.id}`}>Type</Label><Select id={`expense-kind-${expense.id}`} name="kind" defaultValue={expense.kind}><option value="ONE_TIME">One-time</option><option value="RECURRING">Recurring</option></Select></div>
                      <div className="grid gap-2"><Label htmlFor={`expense-frequency-${expense.id}`}>Frequency</Label><Select id={`expense-frequency-${expense.id}`} name="frequency" defaultValue={expense.frequency}><option value="NONE">None</option><option value="DAILY">Daily</option><option value="WEEKLY">Weekly</option><option value="BIWEEKLY">Biweekly</option><option value="MONTHLY">Monthly</option><option value="QUARTERLY">Quarterly</option><option value="ANNUALLY">Annually</option></Select></div>
                      <div className="grid gap-2"><Label htmlFor={`expense-due-${expense.id}`}>Due date</Label><Input id={`expense-due-${expense.id}`} name="dueDate" type="date" defaultValue={expense.dueDate ? format(expense.dueDate, "yyyy-MM-dd") : ""} /></div>
                      <div className="grid gap-2"><Label htmlFor={`expense-paid-${expense.id}`}>Paid date</Label><Input id={`expense-paid-${expense.id}`} name="paidAt" type="date" defaultValue={expense.paidAt ? format(expense.paidAt, "yyyy-MM-dd") : ""} /></div>
                      <div className="grid gap-2"><Label htmlFor={`expense-merchant-${expense.id}`}>Merchant</Label><Input id={`expense-merchant-${expense.id}`} name="merchant" defaultValue={expense.merchant ?? ""} /></div>
                      <div className="grid gap-2 sm:col-span-2"><Label htmlFor={`expense-notes-${expense.id}`}>Notes</Label><Textarea id={`expense-notes-${expense.id}`} name="notes" defaultValue={expense.notes ?? ""} /></div>
                      <Button type="submit" size="sm" className="sm:col-span-2">Save expense</Button>
                    </form>
                  </details>
                </div>
              )) : <EmptyState title="No expenses" body="Add recurring bills or one-time purchases to begin tracking spend." />}
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
