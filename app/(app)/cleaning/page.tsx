import { format } from "date-fns";
import {
  addOfficeRevenue,
  calculateOfficePayPeriod,
  createOfficeClient,
  deleteOfficeClient,
  deleteOfficeRevenue,
  getCleaningData,
  getCleaningTransactionHistory,
  getOfficePayPeriods,
  updateOfficeClient
} from "@/actions/cleaning";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { officePayPeriodCalculation, semiMonthlyPayPeriod } from "@/lib/calculations";
import { formatCurrency } from "@/lib/utils";

const weekdays = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"] as const;
const frequencyLabels = {
  DAILY: "Daily",
  WEEKLY: "Weekly",
  BIWEEKLY: "Biweekly",
  MONTHLY: "Monthly",
  CUSTOM: "Custom"
} as const;

export default async function CleaningPage() {
  const [offices, payPeriods, transactions] = await Promise.all([
    getCleaningData(),
    getOfficePayPeriods(),
    getCleaningTransactionHistory()
  ]);
  const weeklyRevenue = offices.reduce((sum, office) => sum + office.weeklyRevenue, 0);
  const biweeklyRevenue = offices.reduce((sum, office) => sum + office.biweeklyRevenue, 0);
  const monthlyRevenue = offices.reduce((sum, office) => sum + office.monthlyRevenue, 0);
  const annualRevenue = offices.reduce((sum, office) => sum + office.annualRevenue, 0);
  const projectionMonth = format(new Date(), "yyyy-MM");
  const firstHalf = semiMonthlyPayPeriod(projectionMonth, "FIRST_HALF");
  const secondHalf = semiMonthlyPayPeriod(projectionMonth, "SECOND_HALF");
  const projectedPayment = (period: typeof firstHalf) => offices.reduce((sum, office) => {
    const saved = payPeriods.find((entry) =>
      entry.officeClientId === office.id && format(entry.payDate, "yyyy-MM-dd") === format(period.payDate, "yyyy-MM-dd")
    );
    if (saved) return sum + saved.expectedAmount;

    return sum + officePayPeriodCalculation({
      dailyRate: office.dailyRate,
      serviceDays: office.serviceDays,
      periodStart: period.periodStart,
      periodEnd: period.periodEnd,
      unworkedDays: 0,
      madeUpDays: 0
    }).expectedAmount;
  }, 0);
  const firstHalfProjection = projectedPayment(firstHalf);
  const secondHalfProjection = projectedPayment(secondHalf);
  const recordedRevenueTotal = transactions
    .filter((transaction) => transaction.type === "SERVICE_REVENUE")
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const projectedPaymentTotal = transactions
    .filter((transaction) => transaction.type === "PAY_PROJECTION")
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-normal">Office Cleaning Operations</h2>
        <p className="mt-2 text-sm text-muted-foreground">Manage unlimited offices, recurring schedules, service revenue, and location-level KPIs.</p>
      </div>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="glass-panel">
          <CardHeader><CardTitle>Weekly revenue</CardTitle></CardHeader>
          <CardContent className="text-2xl font-semibold">{formatCurrency(weeklyRevenue)}</CardContent>
        </Card>
        <Card className="glass-panel">
          <CardHeader><CardTitle>Biweekly revenue</CardTitle></CardHeader>
          <CardContent className="text-2xl font-semibold">{formatCurrency(biweeklyRevenue)}</CardContent>
        </Card>
        <Card className="glass-panel">
          <CardHeader><CardTitle>Monthly revenue</CardTitle></CardHeader>
          <CardContent className="text-2xl font-semibold">{formatCurrency(monthlyRevenue)}</CardContent>
        </Card>
        <Card className="glass-panel">
          <CardHeader><CardTitle>Annual revenue</CardTitle></CardHeader>
          <CardContent className="text-2xl font-semibold">{formatCurrency(annualRevenue)}</CardContent>
        </Card>
      </section>

      <section className="border-y py-5">
        <div className="mb-5">
          <h3 className="text-lg font-semibold">15th &amp; 30th pay projection</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {format(firstHalf.periodStart, "MMMM yyyy")} · Scheduled office days with saved missed-day and holiday adjustments.
          </p>
        </div>
        <div className="grid gap-5 md:grid-cols-3 md:gap-0">
          <div className="border-b pb-4 md:border-b-0 md:border-r md:pb-0 md:pr-5">
            <p className="text-sm text-muted-foreground">Payment on {format(firstHalf.payDate, "MMM d")}</p>
            <p className="mt-1 text-2xl font-semibold">{formatCurrency(firstHalfProjection)}</p>
            <p className="mt-1 text-xs text-muted-foreground">Services from the 1st through the 15th</p>
          </div>
          <div className="border-b pb-4 md:border-b-0 md:border-r md:px-5 md:pb-0">
            <p className="text-sm text-muted-foreground">Payment on {format(secondHalf.payDate, "MMM d")}</p>
            <p className="mt-1 text-2xl font-semibold">{formatCurrency(secondHalfProjection)}</p>
            <p className="mt-1 text-xs text-muted-foreground">Services from the 16th through month end</p>
          </div>
          <div className="md:pl-5">
            <p className="text-sm text-muted-foreground">Projected monthly payment</p>
            <p className="mt-1 text-2xl font-semibold">{formatCurrency(firstHalfProjection + secondHalfProjection)}</p>
            <p className="mt-1 text-xs text-muted-foreground">Combined 15th and 30th payments</p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[0.85fr_1.15fr]">
        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Add office</CardTitle>
            <CardDescription>Daily rate and service days drive forecasts and recurring schedules.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={createOfficeClient} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Office name</Label>
                <Input id="name" name="name" required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="address">Address</Label>
                <Input id="address" name="address" required />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="dailyRate">Daily rate</Label>
                  <Input id="dailyRate" name="dailyRate" type="number" min="0" step="0.01" required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="frequency">Payment frequency</Label>
                  <Select id="frequency" name="frequency" defaultValue="WEEKLY">
                    <option value="DAILY">Daily</option>
                    <option value="WEEKLY">Weekly</option>
                    <option value="BIWEEKLY">Biweekly</option>
                    <option value="MONTHLY">Monthly</option>
                    <option value="CUSTOM">Custom</option>
                  </Select>
                </div>
              </div>
              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">Service days</legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {weekdays.map((day) => (
                    <label key={day} className="flex items-center gap-2 rounded-md border p-2 text-sm">
                      <input type="checkbox" name="serviceDays" value={day} className="rounded" />
                      {day.slice(0, 3)}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="grid gap-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" name="notes" />
              </div>
              <Button type="submit">Save office</Button>
            </form>
          </CardContent>
        </Card>

        <div className="grid gap-4">
          <Card className="glass-panel">
            <CardHeader>
              <CardTitle>Record service revenue</CardTitle>
              <CardDescription>Revenue entries feed historical comparisons and dashboard charts.</CardDescription>
            </CardHeader>
            <CardContent>
              {offices.length ? (
                <form action={addOfficeRevenue} className="grid gap-4 md:grid-cols-4">
                  <div className="grid gap-2 md:col-span-2">
                    <Label htmlFor="officeClientId">Office</Label>
                    <Select id="officeClientId" name="officeClientId">
                      {offices.map((office) => (
                        <option key={office.id} value={office.id}>{office.name}</option>
                      ))}
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="serviceDate">Service date</Label>
                    <Input id="serviceDate" name="serviceDate" type="date" required />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="amount">Amount</Label>
                    <Input id="amount" name="amount" type="number" step="0.01" min="0" />
                  </div>
                  <Button type="submit" className="md:col-span-4">Record revenue</Button>
                </form>
              ) : (
                <EmptyState title="No offices yet" body="Add an office before recording service revenue." />
              )}
            </CardContent>
          </Card>

          <Card className="glass-panel">
            <CardHeader>
              <CardTitle>15th &amp; 30th pay calculator</CardTitle>
              <CardDescription>Count scheduled services, subtract days not worked, and add holiday services completed early.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {offices.length ? (
                <form action={calculateOfficePayPeriod} className="grid gap-4 md:grid-cols-2">
                  <div className="grid gap-2 md:col-span-2">
                    <Label htmlFor="payOfficeClientId">Office</Label>
                    <Select id="payOfficeClientId" name="officeClientId">
                      {offices.map((office) => (
                        <option key={office.id} value={office.id}>{office.name}</option>
                      ))}
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="payMonth">Month</Label>
                    <Input id="payMonth" name="month" type="month" defaultValue={format(new Date(), "yyyy-MM")} required />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="payPeriod">Pay period</Label>
                    <Select id="payPeriod" name="period" defaultValue="FIRST_HALF">
                      <option value="FIRST_HALF">1st-15th · Paid on 15th</option>
                      <option value="SECOND_HALF">16th-end · Paid on 30th</option>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="unworkedDays">Days not worked</Label>
                    <Input id="unworkedDays" name="unworkedDays" type="number" min="0" max="31" defaultValue="0" required />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="madeUpDays">Holiday days completed early</Label>
                    <Input id="madeUpDays" name="madeUpDays" type="number" min="0" max="31" defaultValue="0" required />
                  </div>
                  <div className="grid gap-2 md:col-span-2">
                    <Label htmlFor="payPeriodNotes">Notes</Label>
                    <Textarea id="payPeriodNotes" name="notes" placeholder="Holiday, closure, or make-up details" />
                  </div>
                  <Button type="submit" className="md:col-span-2">Calculate payday</Button>
                </form>
              ) : (
                <EmptyState title="No offices yet" body="Add an office before calculating a payday." />
              )}

              {payPeriods.length ? (
                <div className="grid gap-3 border-t pt-5">
                  <p className="text-sm font-medium">Recent payday calculations</p>
                  {payPeriods.map((period) => (
                    <div key={period.id} className="rounded-lg border p-4">
                      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <p className="font-medium">{period.officeClient.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {format(period.periodStart, "MMM d")} - {format(period.periodEnd, "MMM d, yyyy")}
                          </p>
                        </div>
                        <div className="sm:text-right">
                          <p className="text-xs text-muted-foreground">Payday {format(period.payDate, "MMM d")}</p>
                          <p className="text-lg font-semibold">{formatCurrency(period.expectedAmount)}</p>
                        </div>
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div><p className="text-xs text-muted-foreground">Scheduled</p><p className="font-semibold">{period.scheduledDays}</p></div>
                        <div><p className="text-xs text-muted-foreground">Not worked</p><p className="font-semibold">{period.unworkedDays}</p></div>
                        <div><p className="text-xs text-muted-foreground">Made up</p><p className="font-semibold">{period.madeUpDays}</p></div>
                        <div><p className="text-xs text-muted-foreground">Billable</p><p className="font-semibold">{period.billableDays}</p></div>
                      </div>
                      {period.notes ? <p className="mt-3 text-sm text-muted-foreground">{period.notes}</p> : null}
                    </div>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card className="glass-panel">
            <CardHeader>
              <CardTitle>Office portfolio</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
              {offices.length ? (
                offices.map((office) => (
                  <div key={office.id} className="rounded-lg border p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="font-medium">{office.name}</p>
                        <p className="mt-1 text-sm text-muted-foreground">{office.address}</p>
                      </div>
                      <form action={deleteOfficeClient}>
                        <input type="hidden" name="id" value={office.id} />
                        <Button type="submit" variant="ghost" size="sm">Archive</Button>
                      </form>
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      <div><p className="text-xs text-muted-foreground">Payment frequency</p><p className="font-semibold">{frequencyLabels[office.frequency]}</p></div>
                      <div><p className="text-xs text-muted-foreground">Daily</p><p className="font-semibold">{formatCurrency(office.dailyRate)}</p></div>
                      <div><p className="text-xs text-muted-foreground">Weekly</p><p className="font-semibold">{formatCurrency(office.weeklyRevenue)}</p></div>
                      <div><p className="text-xs text-muted-foreground">Biweekly</p><p className="font-semibold">{formatCurrency(office.biweeklyRevenue)}</p></div>
                      <div><p className="text-xs text-muted-foreground">Monthly</p><p className="font-semibold">{formatCurrency(office.monthlyRevenue)}</p></div>
                      <div><p className="text-xs text-muted-foreground">Days</p><p className="font-semibold">{office.serviceDays.map((day) => day.slice(0, 3)).join(", ")}</p></div>
                    </div>
                    <details className="mt-4 border-t pt-3">
                      <summary className="cursor-pointer text-sm font-medium">Edit office</summary>
                      <form action={updateOfficeClient} className="mt-4 grid gap-3 sm:grid-cols-2">
                        <input type="hidden" name="id" value={office.id} />
                        <div className="grid gap-2">
                          <Label htmlFor={`office-name-${office.id}`}>Office name</Label>
                          <Input id={`office-name-${office.id}`} name="name" defaultValue={office.name} required />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor={`office-address-${office.id}`}>Address</Label>
                          <Input id={`office-address-${office.id}`} name="address" defaultValue={office.address} required />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor={`office-rate-${office.id}`}>Daily rate</Label>
                          <Input id={`office-rate-${office.id}`} name="dailyRate" type="number" min="0" step="0.01" defaultValue={office.dailyRate} required />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor={`office-frequency-${office.id}`}>Payment frequency</Label>
                          <Select id={`office-frequency-${office.id}`} name="frequency" defaultValue={office.frequency}>
                            <option value="DAILY">Daily</option><option value="WEEKLY">Weekly</option><option value="BIWEEKLY">Biweekly</option><option value="MONTHLY">Monthly</option><option value="CUSTOM">Custom</option>
                          </Select>
                        </div>
                        <fieldset className="grid gap-2 sm:col-span-2">
                          <legend className="text-sm font-medium">Service days</legend>
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {weekdays.map((day) => (
                              <label key={day} className="flex items-center gap-2 rounded-md border p-2 text-sm">
                                <input type="checkbox" name="serviceDays" value={day} defaultChecked={office.serviceDays.includes(day)} className="rounded" />
                                {day.slice(0, 3)}
                              </label>
                            ))}
                          </div>
                        </fieldset>
                        <div className="grid gap-2 sm:col-span-2">
                          <Label htmlFor={`office-notes-${office.id}`}>Notes</Label>
                          <Textarea id={`office-notes-${office.id}`} name="notes" defaultValue={office.notes ?? ""} />
                        </div>
                        <Button type="submit" size="sm" className="sm:col-span-2">Save office</Button>
                      </form>
                    </details>
                  </div>
                ))
              ) : (
                <EmptyState title="No offices configured" body="Create offices to build recurring schedules and revenue forecasts." />
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="border-t pt-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="text-lg font-semibold">Transaction history</h3>
            <p className="mt-1 text-sm text-muted-foreground">All recorded service revenue and saved payday projections for Cleaning Operations.</p>
          </div>
          <div className="grid grid-cols-2 gap-5 sm:text-right">
            <div>
              <p className="text-xs text-muted-foreground">Recorded revenue</p>
              <p className="font-semibold">{formatCurrency(recordedRevenueTotal)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Saved projections</p>
              <p className="font-semibold">{formatCurrency(projectedPaymentTotal)}</p>
            </div>
          </div>
        </div>

        {transactions.length ? (
          <div className="mt-5 border-y">
            {transactions.map((transaction) => (
              <div key={transaction.id} className="grid gap-3 border-b py-4 last:border-b-0 sm:grid-cols-[110px_minmax(0,1fr)_auto] sm:items-center">
                <div>
                  <p className="text-sm font-medium">{format(transaction.date, "MMM d, yyyy")}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{transaction.status}</p>
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">{transaction.officeName}</p>
                    <Badge tone={transaction.type === "SERVICE_REVENUE" ? "success" : "info"}>
                      {transaction.type === "SERVICE_REVENUE" ? "Service revenue" : "Pay projection"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{transaction.details}</p>
                </div>
                <div className="flex items-center gap-2 sm:justify-end">
                  <p className="text-lg font-semibold">{formatCurrency(transaction.amount)}</p>
                  {transaction.type === "SERVICE_REVENUE" ? (
                    <form action={deleteOfficeRevenue}>
                      <input type="hidden" name="id" value={transaction.sourceId} />
                      <Button type="submit" variant="ghost" size="sm">Remove</Button>
                    </form>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-5">
            <EmptyState title="No transactions yet" body="Recorded service revenue and saved payday calculations will appear here." />
          </div>
        )}
      </section>
    </div>
  );
}
