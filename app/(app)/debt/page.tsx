import { createCreditCard, createLoan, deleteCreditCard, deleteLoan, generateDebtStrategy, getDebtData, updateCreditCard, updateLoan } from "@/actions/debt";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency, formatPercent } from "@/lib/utils";

export default async function DebtPage() {
  const data = await getDebtData();
  const totalCardDebt = data.cards.reduce((sum, card) => sum + card.currentBalance, 0);
  const totalLoanDebt = data.loans.reduce((sum, loan) => sum + loan.balance, 0);
  const monthlyInterest = data.cards.reduce((sum, card) => sum + card.monthlyInterest, 0) + data.loans.reduce((sum, loan) => sum + loan.monthlyInterest, 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-normal">Debt Command Center</h2>
        <p className="mt-2 text-sm text-muted-foreground">Manage credit cards, installment loans, payoff order, interest savings, and AI recommendations.</p>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        <Card className="glass-panel"><CardHeader><CardTitle>Credit card debt</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{formatCurrency(totalCardDebt)}</CardContent></Card>
        <Card className="glass-panel"><CardHeader><CardTitle>Loan debt</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{formatCurrency(totalLoanDebt)}</CardContent></Card>
        <Card className="glass-panel"><CardHeader><CardTitle>Monthly interest</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{formatCurrency(monthlyInterest)}</CardContent></Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-[0.85fr_1.15fr]">
        <div className="grid gap-4">
          <Card className="glass-panel">
            <CardHeader><CardTitle>Add credit card</CardTitle></CardHeader>
            <CardContent>
              <form action={createCreditCard} className="grid gap-4">
                <div className="grid gap-2"><Label htmlFor="bank">Bank</Label><Input id="bank" name="bank" required /></div>
                <div className="grid gap-2"><Label htmlFor="cardName">Card name</Label><Input id="cardName" name="cardName" required /></div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-2"><Label htmlFor="apr">APR</Label><Input id="apr" name="apr" type="number" min="0" step="0.01" required /></div>
                  <div className="grid gap-2"><Label htmlFor="creditLimit">Credit limit</Label><Input id="creditLimit" name="creditLimit" type="number" min="0" step="0.01" required /></div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-2"><Label htmlFor="currentBalance">Current balance</Label><Input id="currentBalance" name="currentBalance" type="number" min="0" step="0.01" required /></div>
                  <div className="grid gap-2"><Label htmlFor="minimumPayment">Minimum payment</Label><Input id="minimumPayment" name="minimumPayment" type="number" min="0" step="0.01" required /></div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-2"><Label htmlFor="dueDate">Due date</Label><Input id="dueDate" name="dueDate" type="number" min="1" max="31" required /></div>
                  <div className="grid gap-2"><Label htmlFor="closingDate">Closing date</Label><Input id="closingDate" name="closingDate" type="number" min="1" max="31" required /></div>
                </div>
                <Button type="submit">Save card</Button>
              </form>
            </CardContent>
          </Card>

          <Card className="glass-panel">
            <CardHeader><CardTitle>Add loan</CardTitle></CardHeader>
            <CardContent>
              <form action={createLoan} className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="provider">Provider</Label>
                  <Select id="provider" name="provider" defaultValue="CUSTOM">
                    {["KLARNA", "AFTERPAY", "AFFIRM", "ZIP", "KLOVER", "DAVE", "EARNIN", "MONEYLION", "CUSTOM"].map((provider) => <option key={provider} value={provider}>{provider}</option>)}
                  </Select>
                </div>
                <div className="grid gap-2"><Label htmlFor="customLender">Custom lender</Label><Input id="customLender" name="customLender" /></div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-2"><Label htmlFor="balance">Balance</Label><Input id="balance" name="balance" type="number" min="0" step="0.01" required /></div>
                  <div className="grid gap-2"><Label htmlFor="interestRate">Interest rate</Label><Input id="interestRate" name="interestRate" type="number" min="0" step="0.01" required /></div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-2"><Label htmlFor="monthlyPayment">Monthly payment</Label><Input id="monthlyPayment" name="monthlyPayment" type="number" min="0" step="0.01" required /></div>
                  <div className="grid gap-2"><Label htmlFor="remainingPayments">Remaining payments</Label><Input id="remainingPayments" name="remainingPayments" type="number" min="0" required /></div>
                </div>
                <div className="grid gap-2"><Label htmlFor="loanDueDate">Due date</Label><Input id="loanDueDate" name="dueDate" type="number" min="1" max="31" required /></div>
                <div className="grid gap-2"><Label htmlFor="loanNotes">Notes</Label><Textarea id="loanNotes" name="notes" /></div>
                <Button type="submit">Save loan</Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4">
          <Card className="glass-panel">
            <CardHeader>
              <CardTitle>Payoff strategy</CardTitle>
              <CardDescription>Generate snowball or avalanche ordering from current balances and rates.</CardDescription>
            </CardHeader>
            <CardContent>
              <form action={generateDebtStrategy} className="grid gap-4 md:grid-cols-3">
                <div className="grid gap-2">
                  <Label htmlFor="strategy">Strategy</Label>
                  <Select id="strategy" name="strategy" defaultValue="AVALANCHE"><option value="AVALANCHE">Avalanche</option><option value="SNOWBALL">Snowball</option></Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="extraPayment">Extra payment</Label>
                  <Input id="extraPayment" name="extraPayment" type="number" min="0" step="0.01" defaultValue="0" />
                </div>
                <Button type="submit" className="self-end">Generate</Button>
              </form>
            </CardContent>
          </Card>

          <Card className="glass-panel">
            <CardHeader><CardTitle>Credit cards</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {data.cards.length ? data.cards.map((card) => (
                <div key={card.id} className="rounded-lg border p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div><p className="font-medium">{card.cardName}</p><p className="mt-1 text-sm text-muted-foreground">{card.bank} · {formatPercent(card.utilization)} utilization</p></div>
                    <form action={deleteCreditCard}><input type="hidden" name="id" value={card.id} /><Button type="submit" size="sm" variant="ghost">Archive</Button></form>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div><p className="text-xs text-muted-foreground">Balance</p><p className="font-semibold">{formatCurrency(card.currentBalance)}</p></div>
                    <div><p className="text-xs text-muted-foreground">APR</p><p className="font-semibold">{card.apr}%</p></div>
                    <div><p className="text-xs text-muted-foreground">Interest</p><p className="font-semibold">{formatCurrency(card.monthlyInterest)}</p></div>
                  </div>
                  <Progress className="mt-4" value={card.utilization * 100} />
                  <details className="mt-4 border-t pt-3">
                    <summary className="cursor-pointer text-sm font-medium">Edit card</summary>
                    <form action={updateCreditCard} className="mt-4 grid gap-3 sm:grid-cols-2">
                      <input type="hidden" name="id" value={card.id} />
                      <div className="grid gap-2"><Label htmlFor={`card-bank-${card.id}`}>Bank</Label><Input id={`card-bank-${card.id}`} name="bank" defaultValue={card.bank} required /></div>
                      <div className="grid gap-2"><Label htmlFor={`card-name-${card.id}`}>Card name</Label><Input id={`card-name-${card.id}`} name="cardName" defaultValue={card.cardName} required /></div>
                      <div className="grid gap-2"><Label htmlFor={`card-apr-${card.id}`}>APR</Label><Input id={`card-apr-${card.id}`} name="apr" type="number" min="0" max="99" step="0.01" defaultValue={card.apr} required /></div>
                      <div className="grid gap-2"><Label htmlFor={`card-limit-${card.id}`}>Credit limit</Label><Input id={`card-limit-${card.id}`} name="creditLimit" type="number" min="0" step="0.01" defaultValue={card.creditLimit} required /></div>
                      <div className="grid gap-2"><Label htmlFor={`card-balance-${card.id}`}>Balance</Label><Input id={`card-balance-${card.id}`} name="currentBalance" type="number" min="0" step="0.01" defaultValue={card.currentBalance} required /></div>
                      <div className="grid gap-2"><Label htmlFor={`card-minimum-${card.id}`}>Minimum payment</Label><Input id={`card-minimum-${card.id}`} name="minimumPayment" type="number" min="0" step="0.01" defaultValue={card.minimumPayment} required /></div>
                      <div className="grid gap-2"><Label htmlFor={`card-due-${card.id}`}>Due date</Label><Input id={`card-due-${card.id}`} name="dueDate" type="number" min="1" max="31" defaultValue={card.dueDate} required /></div>
                      <div className="grid gap-2"><Label htmlFor={`card-closing-${card.id}`}>Closing date</Label><Input id={`card-closing-${card.id}`} name="closingDate" type="number" min="1" max="31" defaultValue={card.closingDate} required /></div>
                      <Button type="submit" size="sm" className="sm:col-span-2">Save card</Button>
                    </form>
                  </details>
                </div>
              )) : <EmptyState title="No credit cards" body="Add cards to calculate utilization, monthly interest, and payoff order." />}
            </CardContent>
          </Card>

          <Card className="glass-panel">
            <CardHeader><CardTitle>Loans</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {data.loans.length ? data.loans.map((loan) => (
                <div key={loan.id} className="rounded-lg border p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div><p className="font-medium">{loan.customLender ?? loan.provider}</p><p className="mt-1 text-sm text-muted-foreground">{loan.remainingPayments} payments remaining · {loan.interestRate}% APR</p></div>
                    <div className="flex items-center gap-3"><span className="font-semibold">{formatCurrency(loan.balance)}</span><form action={deleteLoan}><input type="hidden" name="id" value={loan.id} /><Button type="submit" size="sm" variant="ghost">Archive</Button></form></div>
                  </div>
                  <details className="mt-4 border-t pt-3">
                    <summary className="cursor-pointer text-sm font-medium">Edit loan</summary>
                    <form action={updateLoan} className="mt-4 grid gap-3 sm:grid-cols-2">
                      <input type="hidden" name="id" value={loan.id} />
                      <div className="grid gap-2"><Label htmlFor={`loan-provider-${loan.id}`}>Provider</Label><Select id={`loan-provider-${loan.id}`} name="provider" defaultValue={loan.provider}>{["KLARNA", "AFTERPAY", "AFFIRM", "ZIP", "KLOVER", "DAVE", "EARNIN", "MONEYLION", "CUSTOM"].map((provider) => <option key={provider} value={provider}>{provider}</option>)}</Select></div>
                      <div className="grid gap-2"><Label htmlFor={`loan-lender-${loan.id}`}>Custom lender</Label><Input id={`loan-lender-${loan.id}`} name="customLender" defaultValue={loan.customLender ?? ""} /></div>
                      <div className="grid gap-2"><Label htmlFor={`loan-balance-${loan.id}`}>Balance</Label><Input id={`loan-balance-${loan.id}`} name="balance" type="number" min="0" step="0.01" defaultValue={loan.balance} required /></div>
                      <div className="grid gap-2"><Label htmlFor={`loan-rate-${loan.id}`}>Interest rate</Label><Input id={`loan-rate-${loan.id}`} name="interestRate" type="number" min="0" max="99" step="0.01" defaultValue={loan.interestRate} required /></div>
                      <div className="grid gap-2"><Label htmlFor={`loan-payment-${loan.id}`}>Monthly payment</Label><Input id={`loan-payment-${loan.id}`} name="monthlyPayment" type="number" min="0" step="0.01" defaultValue={loan.monthlyPayment} required /></div>
                      <div className="grid gap-2"><Label htmlFor={`loan-remaining-${loan.id}`}>Remaining payments</Label><Input id={`loan-remaining-${loan.id}`} name="remainingPayments" type="number" min="0" max="600" defaultValue={loan.remainingPayments} required /></div>
                      <div className="grid gap-2"><Label htmlFor={`loan-due-${loan.id}`}>Due date</Label><Input id={`loan-due-${loan.id}`} name="dueDate" type="number" min="1" max="31" defaultValue={loan.dueDate} required /></div>
                      <div className="grid gap-2"><Label htmlFor={`loan-notes-${loan.id}`}>Notes</Label><Textarea id={`loan-notes-${loan.id}`} name="notes" defaultValue={loan.notes ?? ""} /></div>
                      <Button type="submit" size="sm" className="sm:col-span-2">Save loan</Button>
                    </form>
                  </details>
                </div>
              )) : <EmptyState title="No loans" body="Add Klarna, Afterpay, Affirm, cash advance, or custom lenders to rank payoff risk." />}
            </CardContent>
          </Card>

          <Card className="glass-panel">
            <CardHeader><CardTitle>Recent strategies</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {data.strategies.length ? data.strategies.map((strategy) => (
                <div key={strategy.id} className="rounded-lg border p-4">
                  <div className="flex items-center justify-between"><p className="font-medium">{strategy.name}</p><Badge tone={strategy.type === "AVALANCHE" ? "info" : "success"}>{strategy.type}</Badge></div>
                  <p className="mt-2 text-sm text-muted-foreground">{strategy.items.length} debts ordered</p>
                </div>
              )) : <EmptyState title="No strategies generated" body="Generate a payoff plan to store rankings and projections." />}
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
