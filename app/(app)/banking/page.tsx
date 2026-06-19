import { format } from "date-fns";
import { createBankAccount, createBankTransaction, deleteBankAccount, deleteBankTransaction, disconnectPlaidConnection, getBankingData, getPlaidConnections, syncPlaidConnectionAction, updateBankAccount, updateBankTransaction } from "@/actions/banking";
import { PlaidConnectButton } from "@/features/banking/plaid-connect-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";

export default async function BankingPage() {
  const [accounts, plaidConnections] = await Promise.all([getBankingData(), getPlaidConnections()]);
  const plaidConfigured = Boolean(process.env.PLAID_CLIENT_ID && process.env.PLAID_SECRET);
  const cash = accounts.reduce((sum, account) => sum + account.currentBalance, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-normal">Banking</h2>
          <p className="mt-2 text-sm text-muted-foreground">Manual and Plaid-synced accounts for deposits, withdrawals, transfers, and trends.</p>
        </div>
        <PlaidConnectButton enabled={plaidConfigured} />
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        <Card className="glass-panel"><CardHeader><CardTitle>Cash balance</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{formatCurrency(cash)}</CardContent></Card>
        <Card className="glass-panel"><CardHeader><CardTitle>Accounts</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{accounts.length}</CardContent></Card>
        <Card className="glass-panel"><CardHeader><CardTitle>Recent transactions</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{accounts.reduce((sum, account) => sum + account.transactions.length, 0)}</CardContent></Card>
      </section>

      <Card className="glass-panel">
        <CardHeader>
          <CardTitle>Plaid connections</CardTitle>
          <CardDescription>Incremental account and transaction sync using each Item cursor.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {!plaidConfigured ? <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">Add Plaid credentials to enable bank connections and synchronization.</p> : null}
          {plaidConnections.length ? plaidConnections.map((connection) => (
            <div key={connection.id} className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium">{connection.institutionName ?? "Connected institution"}</p>
                <p className="mt-1 text-sm text-muted-foreground">{connection._count.bankAccounts} active accounts · {connection.lastSyncedAt ? `Synced ${format(connection.lastSyncedAt, "MMM d, yyyy h:mm a")}` : "Waiting for first sync"}</p>
              </div>
              <div className="flex gap-2">
                <form action={syncPlaidConnectionAction}><input type="hidden" name="connectionId" value={connection.id} /><Button type="submit" variant="outline" size="sm">Sync now</Button></form>
                <form action={disconnectPlaidConnection}><input type="hidden" name="connectionId" value={connection.id} /><Button type="submit" variant="ghost" size="sm">Disconnect</Button></form>
              </div>
            </div>
          )) : <EmptyState title="No Plaid connections" body="Connect an institution to import accounts and transaction updates." />}
        </CardContent>
      </Card>

      <section className="grid gap-4 xl:grid-cols-[0.85fr_1.15fr]">
        <div className="grid gap-4">
          <Card className="glass-panel">
            <CardHeader><CardTitle>Add bank account</CardTitle></CardHeader>
            <CardContent>
              <form action={createBankAccount} className="grid gap-4">
                <div className="grid gap-2"><Label htmlFor="name">Name</Label><Input id="name" name="name" required /></div>
                <div className="grid gap-2"><Label htmlFor="institution">Institution</Label><Input id="institution" name="institution" /></div>
                <div className="grid gap-2">
                  <Label htmlFor="accountType">Type</Label>
                  <Select id="accountType" name="accountType" defaultValue="CHECKING"><option value="CHECKING">Checking</option><option value="SAVINGS">Savings</option><option value="BUSINESS">Business</option><option value="CREDIT">Credit</option><option value="OTHER">Other</option></Select>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-2"><Label htmlFor="currentBalance">Current balance</Label><Input id="currentBalance" name="currentBalance" type="number" step="0.01" required /></div>
                  <div className="grid gap-2"><Label htmlFor="availableBalance">Available balance</Label><Input id="availableBalance" name="availableBalance" type="number" step="0.01" /></div>
                </div>
                <Button type="submit">Save account</Button>
              </form>
            </CardContent>
          </Card>

          <Card className="glass-panel">
            <CardHeader><CardTitle>Add transaction</CardTitle></CardHeader>
            <CardContent>
              {accounts.length ? (
                <form action={createBankTransaction} className="grid gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="bankAccountId">Account</Label>
                    <Select id="bankAccountId" name="bankAccountId">{accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</Select>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="grid gap-2"><Label htmlFor="amount">Amount</Label><Input id="amount" name="amount" type="number" step="0.01" required /></div>
                    <div className="grid gap-2"><Label htmlFor="type">Type</Label><Select id="type" name="type" defaultValue="DEPOSIT"><option value="DEPOSIT">Deposit</option><option value="WITHDRAWAL">Withdrawal</option><option value="TRANSFER">Transfer</option><option value="FEE">Fee</option><option value="INTEREST">Interest</option></Select></div>
                  </div>
                  <div className="grid gap-2"><Label htmlFor="description">Description</Label><Input id="description" name="description" required /></div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="grid gap-2"><Label htmlFor="postedAt">Posted at</Label><Input id="postedAt" name="postedAt" type="date" required /></div>
                    <div className="grid gap-2"><Label htmlFor="category">Category</Label><Input id="category" name="category" /></div>
                  </div>
                  <Button type="submit">Save transaction</Button>
                </form>
              ) : <EmptyState title="No accounts" body="Create or connect an account before recording transactions." />}
            </CardContent>
          </Card>
        </div>

        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Accounts and activity</CardTitle>
            <CardDescription>Balances update from manual transactions and Plaid sync jobs.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {accounts.length ? accounts.map((account) => (
              <div key={account.id} className="rounded-lg border p-4">
                <div className="flex items-start justify-between gap-3">
                  <div><p className="font-medium">{account.name}</p><p className="mt-1 text-sm text-muted-foreground">{account.institution ?? "Manual account"} · {account.accountType.toLowerCase()}</p></div>
                  <div className="flex items-center gap-2"><p className="text-lg font-semibold">{formatCurrency(account.currentBalance)}</p><form action={deleteBankAccount}><input type="hidden" name="id" value={account.id} /><Button type="submit" variant="ghost" size="sm">Archive</Button></form></div>
                </div>
                <details className="mt-4 border-t pt-3">
                  <summary className="cursor-pointer text-sm font-medium">Edit account</summary>
                  <form action={updateBankAccount} className="mt-4 grid gap-3 sm:grid-cols-2">
                    <input type="hidden" name="id" value={account.id} />
                    <div className="grid gap-2"><Label htmlFor={`account-name-${account.id}`}>Name</Label><Input id={`account-name-${account.id}`} name="name" defaultValue={account.name} required /></div>
                    <div className="grid gap-2"><Label htmlFor={`account-institution-${account.id}`}>Institution</Label><Input id={`account-institution-${account.id}`} name="institution" defaultValue={account.institution ?? ""} /></div>
                    <div className="grid gap-2"><Label htmlFor={`account-type-${account.id}`}>Type</Label><Select id={`account-type-${account.id}`} name="accountType" defaultValue={account.accountType}><option value="CHECKING">Checking</option><option value="SAVINGS">Savings</option><option value="BUSINESS">Business</option><option value="CREDIT">Credit</option><option value="OTHER">Other</option></Select></div>
                    <div className="grid gap-2"><Label htmlFor={`account-balance-${account.id}`}>Current balance</Label><Input id={`account-balance-${account.id}`} name="currentBalance" type="number" step="0.01" defaultValue={account.currentBalance} required /></div>
                    <div className="grid gap-2 sm:col-span-2"><Label htmlFor={`account-available-${account.id}`}>Available balance</Label><Input id={`account-available-${account.id}`} name="availableBalance" type="number" step="0.01" defaultValue={account.availableBalance ?? ""} /></div>
                    <Button type="submit" size="sm" className="sm:col-span-2">Save account</Button>
                  </form>
                </details>
                <div className="mt-4 grid gap-2">
                  {account.transactions.length ? account.transactions.map((transaction) => (
                    <div key={transaction.id} className="rounded-md bg-muted/50 px-3 py-2 text-sm">
                      <div className="flex items-center justify-between gap-3">
                        <span>{transaction.description}</span>
                        <div className="flex items-center gap-2"><span className={transaction.amount >= 0 ? "text-emerald-600" : "text-red-600"}>{formatCurrency(transaction.amount)}</span><form action={deleteBankTransaction}><input type="hidden" name="id" value={transaction.id} /><Button type="submit" variant="ghost" size="sm">Remove</Button></form></div>
                      </div>
                      <details className="mt-2 border-t pt-2">
                        <summary className="cursor-pointer text-xs font-medium">Edit transaction</summary>
                        <form action={updateBankTransaction} className="mt-3 grid gap-3 sm:grid-cols-2">
                          <input type="hidden" name="id" value={transaction.id} />
                          <div className="grid gap-2 sm:col-span-2"><Label htmlFor={`transaction-account-${transaction.id}`}>Account</Label><Select id={`transaction-account-${transaction.id}`} name="bankAccountId" defaultValue={account.id}>{accounts.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}</Select></div>
                          <div className="grid gap-2"><Label htmlFor={`transaction-amount-${transaction.id}`}>Amount</Label><Input id={`transaction-amount-${transaction.id}`} name="amount" type="number" min="0" step="0.01" defaultValue={Math.abs(transaction.amount)} required /></div>
                          <div className="grid gap-2"><Label htmlFor={`transaction-type-${transaction.id}`}>Type</Label><Select id={`transaction-type-${transaction.id}`} name="type" defaultValue={transaction.type}><option value="DEPOSIT">Deposit</option><option value="WITHDRAWAL">Withdrawal</option><option value="TRANSFER">Transfer</option><option value="FEE">Fee</option><option value="INTEREST">Interest</option></Select></div>
                          <div className="grid gap-2 sm:col-span-2"><Label htmlFor={`transaction-description-${transaction.id}`}>Description</Label><Input id={`transaction-description-${transaction.id}`} name="description" defaultValue={transaction.description} required /></div>
                          <div className="grid gap-2"><Label htmlFor={`transaction-date-${transaction.id}`}>Posted at</Label><Input id={`transaction-date-${transaction.id}`} name="postedAt" type="date" defaultValue={format(transaction.postedAt, "yyyy-MM-dd")} required /></div>
                          <div className="grid gap-2"><Label htmlFor={`transaction-category-${transaction.id}`}>Category</Label><Input id={`transaction-category-${transaction.id}`} name="category" defaultValue={transaction.category ?? ""} /></div>
                          <Button type="submit" size="sm" className="sm:col-span-2">Save transaction</Button>
                        </form>
                      </details>
                    </div>
                  )) : <p className="text-sm text-muted-foreground">No transactions recorded.</p>}
                </div>
              </div>
            )) : <EmptyState title="No bank accounts" body="Add checking, savings, or business accounts to start cash flow reporting." />}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
