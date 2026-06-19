import PDFDocument from "pdfkit";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertPermission } from "@/lib/rbac";
import { getTenant } from "@/lib/tenant";

export const runtime = "nodejs";

type ReportPayload = {
  summary?: Record<string, number>;
  officeRevenue?: Array<Record<string, unknown>>;
  expenses?: Array<Record<string, unknown>>;
  debts?: Array<Record<string, unknown>>;
  taxes?: Array<Record<string, unknown>>;
};

function csvEscape(value: unknown) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

function xmlEscape(value: unknown) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function worksheetXml(name: string, rows: Array<Record<string, unknown>>) {
  const columns = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
  const header = `<Row>${columns.map((column) => `<Cell><Data ss:Type="String">${xmlEscape(column)}</Data></Cell>`).join("")}</Row>`;
  const body = rows
    .map((row) => `<Row>${columns.map((column) => `<Cell><Data ss:Type="${typeof row[column] === "number" ? "Number" : "String"}">${xmlEscape(row[column])}</Data></Cell>`).join("")}</Row>`)
    .join("");
  return `<Worksheet ss:Name="${xmlEscape(name)}"><Table>${header}${body}</Table></Worksheet>`;
}

function toExcelXml(title: string, data: ReportPayload) {
  const summaryRows = Object.entries(data.summary ?? {}).map(([metric, value]) => ({ metric, value }));
  return `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <DocumentProperties xmlns="urn:schemas-microsoft-com:office:office"><Title>${xmlEscape(title)}</Title></DocumentProperties>
 ${worksheetXml("Summary", summaryRows)}
 ${worksheetXml("Expenses", data.expenses ?? [])}
 ${worksheetXml("Debts", data.debts ?? [])}
 ${worksheetXml("Taxes", data.taxes ?? [])}
 ${worksheetXml("OfficeRevenue", data.officeRevenue ?? [])}
</Workbook>`;
}

function toCsv(data: ReportPayload) {
  const rows = [["Section", "Metric", "Value"]];
  for (const [metric, value] of Object.entries(data.summary ?? {})) rows.push(["Summary", metric, String(value)]);
  for (const [section, items] of Object.entries({
    OfficeRevenue: data.officeRevenue ?? [],
    Expenses: data.expenses ?? [],
    Debts: data.debts ?? [],
    Taxes: data.taxes ?? []
  })) {
    for (const item of items) {
      rows.push([section, "record", JSON.stringify(item)]);
    }
  }
  return rows.map((row) => row.map(csvEscape).join(",")).join("\n");
}

async function toPdf(title: string, data: ReportPayload) {
  const doc = new PDFDocument({ margin: 48 });
  const chunks: Buffer[] = [];
  doc.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
  const done = new Promise<Buffer>((resolve) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
  });

  doc.fontSize(20).text(title);
  doc.moveDown();
  doc.fontSize(12).text("Summary");
  for (const [metric, value] of Object.entries(data.summary ?? {})) {
    doc.text(`${metric}: ${value}`);
  }
  doc.moveDown();
  doc.text(`Expenses: ${(data.expenses ?? []).length}`);
  doc.text(`Debts: ${(data.debts ?? []).length}`);
  doc.text(`Tax records: ${(data.taxes ?? []).length}`);
  doc.end();

  return done;
}

export async function GET(request: Request, { params }: { params: Promise<{ reportId: string }> }) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "reports:export");
  const { reportId } = await params;
  const report = await prisma.report.findFirstOrThrow({
    where: { id: reportId, organizationId: tenant.organizationId }
  });
  const data = report.data as ReportPayload;
  const format = new URL(request.url).searchParams.get("format") ?? "csv";
  const filenameBase = report.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  if (format === "xls" || format === "xlsx") {
    return new NextResponse(toExcelXml(report.title, data), {
      headers: {
        "content-type": "application/vnd.ms-excel; charset=utf-8",
        "content-disposition": `attachment; filename="${filenameBase}.xls"`
      }
    });
  }

  if (format === "pdf") {
    const buffer = await toPdf(report.title, data);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename="${filenameBase}.pdf"`
      }
    });
  }

  return new NextResponse(toCsv(data), {
    headers: {
      "content-type": "text/csv",
      "content-disposition": `attachment; filename="${filenameBase}.csv"`
    }
  });
}
