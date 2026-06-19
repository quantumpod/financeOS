import { format } from "date-fns";
import { generateMonthlyReport, getReportsData } from "@/actions/reports";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCurrency } from "@/lib/utils";

type ReportData = {
  summary?: {
    income?: number;
    expenses?: number;
    cashFlow?: number;
    availableCash?: number;
    totalDebt?: number;
  };
};

export default async function ReportsPage() {
  const reports = await getReportsData();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-normal">Reporting</h2>
        <p className="mt-2 text-sm text-muted-foreground">Generate monthly, annual, debt, income, tax, and cash-flow reports with PDF, CSV, and Excel exports.</p>
      </div>

      <section className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Generate monthly report</CardTitle>
            <CardDescription>Report records are stored for auditability and export history.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={generateMonthlyReport} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="month">Month</Label>
                <Input id="month" name="month" type="month" defaultValue={format(new Date(), "yyyy-MM")} required />
              </div>
              <Button type="submit">Generate report</Button>
            </form>
          </CardContent>
        </Card>

        <Card className="glass-panel">
          <CardHeader><CardTitle>Generated reports</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {reports.length ? reports.map((report) => {
              const data = report.data as ReportData;
              return (
                <div key={report.id} className="rounded-lg border p-4">
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div>
                      <p className="font-medium">{report.title}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{format(report.periodStart, "MMM d")} - {format(report.periodEnd, "MMM d, yyyy")}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button asChild variant="outline" size="sm"><a href={`/api/reports/${report.id}/export?format=csv`}>CSV</a></Button>
                      <Button asChild variant="outline" size="sm"><a href={`/api/reports/${report.id}/export?format=xls`}>Excel</a></Button>
                      <Button asChild variant="outline" size="sm"><a href={`/api/reports/${report.id}/export?format=pdf`}>PDF</a></Button>
                    </div>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div><p className="text-xs text-muted-foreground">Income</p><p className="font-semibold">{formatCurrency(data.summary?.income ?? 0)}</p></div>
                    <div><p className="text-xs text-muted-foreground">Expenses</p><p className="font-semibold">{formatCurrency(data.summary?.expenses ?? 0)}</p></div>
                    <div><p className="text-xs text-muted-foreground">Cash flow</p><p className="font-semibold">{formatCurrency(data.summary?.cashFlow ?? 0)}</p></div>
                  </div>
                </div>
              );
            }) : <EmptyState title="No reports" body="Generate a report to export PDF, CSV, or Excel files." />}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
