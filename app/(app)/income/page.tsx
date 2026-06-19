import { format } from "date-fns";
import {
  createEmploymentIncome,
  createPaycheckProjection,
  deleteEmploymentIncome,
  getIncomeData,
  updateEmploymentPaySettings
} from "@/actions/income";
import { Badge } from "@/components/ui/badge";
import { PaymentDeductionFields } from "@/components/employment/payment-deduction-fields";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { paycheckProjection, upcomingSemiMonthlyEmploymentPeriods } from "@/lib/calculations";
import { formatCurrency } from "@/lib/utils";

const paymentMethodLabels = {
  CASH: "Cash",
  CHECK: "Check",
  DIRECT_DEPOSIT: "Direct deposit"
} as const;

export default async function IncomePage() {
  const employment = await getIncomeData();
  const monthlyGrossTotal = employment.reduce((sum, item) => sum + item.monthlyGross, 0);
  const monthlyTaxesTotal = employment.reduce((sum, item) => sum + item.monthlyTaxes, 0);
  const monthlyNetTotal = employment.reduce((sum, item) => sum + item.monthlyNet, 0);
  const annualNetTotal = employment.reduce((sum, item) => sum + item.annualNet, 0);
  const paycheckHistory = employment
    .flatMap((income) => income.paychecks.map((paycheck) => ({ ...paycheck, employerName: income.employerName })))
    .sort((left, right) => right.payDate.getTime() - left.payDate.getTime());
  const upcomingPeriods = upcomingSemiMonthlyEmploymentPeriods(new Date(), 6);
  const automaticPaychecks = employment
    .filter((income) => income.paySchedule === "BIMONTHLY")
    .flatMap((income) => upcomingPeriods.map((period) => ({
      ...period,
      ...paycheckProjection({
        hourlyRate: income.hourlyRate,
        hoursPerDay: income.hoursPerDay,
        daysWorked: period.regularDays,
        federalIncomeTaxRate: income.federalIncomeTaxRate,
        socialSecurityTaxRate: income.socialSecurityTaxRate,
        medicareTaxRate: income.medicareTaxRate,
        californiaStateIncomeTaxRate: income.californiaStateIncomeTaxRate,
        californiaStateDiTaxRate: income.californiaStateDiTaxRate,
        otherDeductions: income.otherDeductions
      }),
      employerId: income.id,
      employerName: income.employerName,
      paymentMethod: income.paymentMethod
    })));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-normal">Primary Employment</h2>
        <p className="mt-2 text-sm text-muted-foreground">Track employer income, pay schedule, paycheck timing, and annual forecasts.</p>
      </div>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Monthly gross</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">{formatCurrency(monthlyGrossTotal)}</CardContent>
        </Card>
        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Statutory deductions</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">{formatCurrency(monthlyTaxesTotal)}</CardContent>
        </Card>
        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Monthly net</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">{formatCurrency(monthlyNetTotal)}</CardContent>
        </Card>
        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Annual net</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">{formatCurrency(annualNetTotal)}</CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Add employment income</CardTitle>
            <CardDescription>Supports cash, check, and direct deposit pay methods.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={createEmploymentIncome} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="employerName">Employer name</Label>
                <Input id="employerName" name="employerName" required />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="hourlyRate">Hourly rate</Label>
                  <Input id="hourlyRate" name="hourlyRate" type="number" min="0" step="0.01" required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="hoursPerDay">Scheduled hours per workday</Label>
                  <Input id="hoursPerDay" name="hoursPerDay" type="number" min="0" max="24" step="0.25" required />
                </div>
              </div>
              <PaymentDeductionFields
                idPrefix="new-employment"
                defaultPaymentMethod="DIRECT_DEPOSIT"
                defaults={{
                  federalIncomeTaxRate: 12,
                  socialSecurityTaxRate: 6.2,
                  medicareTaxRate: 1.45,
                  californiaStateIncomeTaxRate: 4,
                  californiaStateDiTaxRate: 1.3,
                  otherDeductions: 0
                }}
              />
              <div className="grid gap-2">
                <Label htmlFor="paySchedule">Pay schedule</Label>
                <Select id="paySchedule" name="paySchedule" defaultValue="BIMONTHLY">
                  <option value="FIFTEENTH">15th of month</option>
                  <option value="THIRTIETH">30th of month</option>
                  <option value="BIMONTHLY">15th and 30th</option>
                  <option value="WEEKLY">Weekly</option>
                  <option value="BIWEEKLY">Biweekly</option>
                  <option value="MONTHLY">Monthly</option>
                  <option value="CUSTOM">Custom</option>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" name="notes" />
              </div>
              <Button type="submit">Save employment income</Button>
            </form>
          </CardContent>
        </Card>

        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Income forecast</CardTitle>
            <CardDescription>Projected from hourly rate, hours, and worked days.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {employment.length ? (
              employment.map((income) => (
                <div key={income.id} className="rounded-lg border p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{income.employerName}</p>
                        <Badge tone={income.paymentMethod === "CASH" ? "warning" : "info"}>{paymentMethodLabels[income.paymentMethod]}</Badge>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {formatCurrency(income.hourlyRate)}/hr · {income.hoursPerDay} hrs/day · {income.regularDays} weekdays this month
                      </p>
                    </div>
                    <form action={deleteEmploymentIncome}>
                      <input type="hidden" name="id" value={income.id} />
                      <Button type="submit" variant="ghost" size="sm">Archive</Button>
                    </form>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Monthly gross</p>
                      <p className="font-semibold">{formatCurrency(income.monthlyGross)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Deductions</p>
                      <p className="font-semibold">{formatCurrency(income.monthlyTaxes)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Monthly net</p>
                      <p className="font-semibold">{formatCurrency(income.monthlyNet)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Next check</p>
                      <p className="font-semibold">{format(income.nextPaycheck, "MMM d")}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    Federal Income {income.federalIncomeTaxRate}% · Social Security {income.socialSecurityTaxRate}% · Medicare {income.medicareTaxRate}% · California State Income {income.californiaStateIncomeTaxRate}% · California State DI {income.californiaStateDiTaxRate}%
                  </p>
                  <details className="mt-4 border-t pt-3">
                    <summary className="cursor-pointer text-sm font-medium">Edit employment</summary>
                    <form action={updateEmploymentPaySettings} className="mt-4 grid gap-3 sm:grid-cols-2">
                      <input type="hidden" name="id" value={income.id} />
                      <div className="grid gap-2 sm:col-span-2">
                        <Label htmlFor={`settings-employer-${income.id}`}>Employer name</Label>
                        <Input id={`settings-employer-${income.id}`} name="employerName" defaultValue={income.employerName} required />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor={`settings-rate-${income.id}`}>Hourly rate</Label>
                        <Input id={`settings-rate-${income.id}`} name="hourlyRate" type="number" min="0" step="0.01" defaultValue={income.hourlyRate} required />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor={`settings-hours-${income.id}`}>Scheduled hours per workday</Label>
                        <Input id={`settings-hours-${income.id}`} name="hoursPerDay" type="number" min="0" max="24" step="0.25" defaultValue={income.hoursPerDay} required />
                      </div>
                      <div className="sm:col-span-2">
                        <PaymentDeductionFields
                          idPrefix={`settings-${income.id}`}
                          defaultPaymentMethod={income.paymentMethod}
                          defaults={{
                            federalIncomeTaxRate: income.federalIncomeTaxRate,
                            socialSecurityTaxRate: income.socialSecurityTaxRate,
                            medicareTaxRate: income.medicareTaxRate,
                            californiaStateIncomeTaxRate: income.californiaStateIncomeTaxRate,
                            californiaStateDiTaxRate: income.californiaStateDiTaxRate,
                            otherDeductions: income.otherDeductions
                          }}
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor={`settings-schedule-${income.id}`}>Pay schedule</Label>
                        <Select id={`settings-schedule-${income.id}`} name="paySchedule" defaultValue={income.paySchedule}>
                          <option value="FIFTEENTH">15th of month</option>
                          <option value="THIRTIETH">30th of month</option>
                          <option value="BIMONTHLY">15th and 30th</option>
                          <option value="WEEKLY">Weekly</option>
                          <option value="BIWEEKLY">Biweekly</option>
                          <option value="MONTHLY">Monthly</option>
                          <option value="CUSTOM">Custom</option>
                        </Select>
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor={`settings-notes-${income.id}`}>Notes</Label>
                        <Textarea id={`settings-notes-${income.id}`} name="notes" defaultValue={income.notes ?? ""} />
                      </div>
                      <Button type="submit" size="sm" className="sm:col-span-2">Save employment</Button>
                    </form>
                  </details>
                </div>
              ))
            ) : (
              <EmptyState title="No employment records" body="Add your primary employment income to calculate paycheck and annual forecasts." />
            )}
          </CardContent>
        </Card>
      </section>

      <Card className="glass-panel">
        <CardHeader>
          <CardTitle>Paycheck projection</CardTitle>
          <CardDescription>Weekdays are counted automatically; saved checks use the actual regular and extra hours worked.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
          {employment.length ? (
            <form action={createPaycheckProjection} className="grid content-start gap-4">
              <div className="grid gap-2">
                <Label htmlFor="employmentIncomeId">Employer</Label>
                <Select id="employmentIncomeId" name="employmentIncomeId">
                  {employment.map((income) => (
                    <option key={income.id} value={income.id}>{income.employerName} · {paymentMethodLabels[income.paymentMethod]}</option>
                  ))}
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="payDate">Payroll period</Label>
                <Select id="payDate" name="payDate">
                  {upcomingPeriods.map((period) => (
                    <option key={period.payDate.toISOString()} value={format(period.payDate, "yyyy-MM-dd")}>
                      {format(period.payDate, "MMM d")} · {format(period.periodStart, "MMM d")}-{format(period.periodEnd, "MMM d")} · {period.regularDays} weekdays
                    </option>
                  ))}
                </Select>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="regularHours">Regular hours worked</Label>
                  <Input id="regularHours" name="regularHours" type="number" min="0" max="744" step="0.25" required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="extraHours">Extra weekend/overtime hours</Label>
                  <Input id="extraHours" name="extraHours" type="number" min="0" max="744" step="0.25" defaultValue="0" required />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="paycheckNotes">Notes</Label>
                <Textarea id="paycheckNotes" name="notes" placeholder="Overtime, holiday, cash payment, or adjustment details" />
              </div>
              <Button type="submit">Calculate and save projection</Button>
            </form>
          ) : (
            <EmptyState title="No employer available" body="Add employment income before creating a paycheck projection." />
          )}

          <div className="min-w-0">
            <p className="text-sm font-medium">Automatic upcoming projections</p>
            {automaticPaychecks.length ? (
              <div className="mt-3 border-y">
                {automaticPaychecks.map((paycheck) => (
                  <div key={`${paycheck.employerId}-${paycheck.payDate.toISOString()}`} className="grid gap-3 border-b py-4 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{paycheck.employerName}</p>
                        <Badge tone="info">Pay {format(paycheck.payDate, "MMM d")}</Badge>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {format(paycheck.periodStart, "MMM d")} - {format(paycheck.periodEnd, "MMM d")} · {paycheck.regularDays} weekdays · weekends excluded
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-4 sm:text-right">
                      <div><p className="text-xs text-muted-foreground">Gross</p><p className="font-semibold">{formatCurrency(paycheck.grossAmount)}</p></div>
                      <div><p className="text-xs text-muted-foreground">Deductions</p><p className="font-semibold">{formatCurrency(paycheck.totalDeductions)}</p></div>
                      <div><p className="text-xs text-muted-foreground">Net</p><p className="font-semibold">{formatCurrency(paycheck.netAmount)}</p></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-3">
                <EmptyState title="No semi-monthly employer" body="Automatic 15th and 30th projections appear for employment using that pay schedule." />
              </div>
            )}

            <p className="mt-6 text-sm font-medium">Projected paycheck history</p>
            {paycheckHistory.length ? (
              <div className="mt-3 border-y">
                {paycheckHistory.map((paycheck) => (
                  <div key={paycheck.id} className="grid gap-3 border-b py-4 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_auto]">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{paycheck.employerName}</p>
                        <Badge tone={paycheck.paymentMethod === "CASH" ? "warning" : "info"}>{paymentMethodLabels[paycheck.paymentMethod]}</Badge>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {format(paycheck.payDate, "MMM d, yyyy")} · {paycheck.regularDays} weekdays · {paycheck.regularHours} regular hrs + {paycheck.extraHours} extra hrs
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Federal Income {formatCurrency(paycheck.federalIncomeTax)} · Social Security {formatCurrency(paycheck.socialSecurityTax)} · Medicare {formatCurrency(paycheck.medicareTax)} · California State Income {formatCurrency(paycheck.californiaStateIncomeTax)} · California State DI {formatCurrency(paycheck.californiaStateDiTax)} · Other {formatCurrency(paycheck.otherDeductions)}
                      </p>
                      {paycheck.notes ? <p className="mt-2 text-sm text-muted-foreground">{paycheck.notes}</p> : null}
                    </div>
                    <div className="grid grid-cols-3 gap-4 sm:text-right">
                      <div><p className="text-xs text-muted-foreground">Gross</p><p className="font-semibold">{formatCurrency(paycheck.grossAmount)}</p></div>
                      <div><p className="text-xs text-muted-foreground">Deductions</p><p className="font-semibold">{formatCurrency(paycheck.federalIncomeTax + paycheck.socialSecurityTax + paycheck.medicareTax + paycheck.californiaStateIncomeTax + paycheck.californiaStateDiTax + paycheck.otherDeductions)}</p></div>
                      <div><p className="text-xs text-muted-foreground">Net</p><p className="font-semibold">{formatCurrency(paycheck.netAmount)}</p></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-3">
                <EmptyState title="No paycheck projections" body="Saved automatic payroll calculations and extra-hour adjustments will appear here." />
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
