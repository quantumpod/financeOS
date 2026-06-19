import { createTaxRecord, generateTaxEstimate, getTaxData } from "@/actions/taxes";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";

export default async function TaxesPage() {
  const data = await getTaxData();
  const latest = data.estimates[0];
  const year = new Date().getFullYear();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-normal">Tax Tracker</h2>
        <p className="mt-2 text-sm text-muted-foreground">Track W2, 1099, business income, deductions, reserves, quarterly estimates, and year-end forecast.</p>
      </div>

      <section className="grid gap-4 md:grid-cols-4">
        <Card className="glass-panel"><CardHeader><CardTitle>Federal</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{formatCurrency(latest?.federalTax ?? 0)}</CardContent></Card>
        <Card className="glass-panel"><CardHeader><CardTitle>California</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{formatCurrency(latest?.californiaTax ?? 0)}</CardContent></Card>
        <Card className="glass-panel"><CardHeader><CardTitle>Self employment</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{formatCurrency(latest?.selfEmploymentTax ?? 0)}</CardContent></Card>
        <Card className="glass-panel"><CardHeader><CardTitle>Monthly reserve</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{formatCurrency(latest?.monthlyReserve ?? 0)}</CardContent></Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Add tax record</CardTitle>
            <CardDescription>Records feed federal, California, and self-employment reserve estimates.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={createTaxRecord} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="type">Type</Label>
                <Select id="type" name="type" defaultValue="W2">
                  <option value="W2">W2 income</option>
                  <option value="FORM_1099">1099 income</option>
                  <option value="BUSINESS_INCOME">Business income</option>
                  <option value="DEDUCTION">Deduction</option>
                  <option value="ESTIMATED_PAYMENT">Estimated payment</option>
                  <option value="OTHER">Other</option>
                </Select>
              </div>
              <div className="grid gap-2"><Label htmlFor="description">Description</Label><Input id="description" name="description" required /></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2"><Label htmlFor="amount">Amount</Label><Input id="amount" name="amount" type="number" step="0.01" required /></div>
                <div className="grid gap-2"><Label htmlFor="taxYear">Tax year</Label><Input id="taxYear" name="taxYear" type="number" defaultValue={year} required /></div>
              </div>
              <div className="grid gap-2"><Label htmlFor="recordedAt">Recorded at</Label><Input id="recordedAt" name="recordedAt" type="date" required /></div>
              <Button type="submit">Save tax record</Button>
            </form>
            <form action={generateTaxEstimate} className="mt-4 flex gap-3">
              <input type="hidden" name="taxYear" value={year} />
              <Button type="submit" variant="outline">Generate estimate</Button>
            </form>
          </CardContent>
        </Card>

        <div className="grid gap-4">
          <Card className="glass-panel">
            <CardHeader><CardTitle>Tax records</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {data.records.length ? data.records.map((record) => (
                <div key={record.id} className="flex items-center justify-between rounded-lg border p-4">
                  <div><p className="font-medium">{record.description}</p><p className="mt-1 text-sm text-muted-foreground">{record.type.replace("_", " ")}</p></div>
                  <p className="font-semibold">{formatCurrency(record.amount)}</p>
                </div>
              )) : <EmptyState title="No tax records" body="Add W2, 1099, business income, deductions, or estimated payments." />}
            </CardContent>
          </Card>

          <Card className="glass-panel">
            <CardHeader><CardTitle>Quarterly estimate</CardTitle></CardHeader>
            <CardContent>
              {latest ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border p-4"><p className="text-sm text-muted-foreground">Quarterly estimate</p><p className="mt-1 text-xl font-semibold">{formatCurrency(latest.quarterlyEstimate)}</p></div>
                  <div className="rounded-lg border p-4"><p className="text-sm text-muted-foreground">Year-end forecast</p><p className="mt-1 text-xl font-semibold">{formatCurrency(latest.yearEndForecast)}</p></div>
                </div>
              ) : <EmptyState title="No estimate" body="Generate a tax estimate after adding records." />}
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
