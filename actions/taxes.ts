"use server";

import { AuditAction } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import { taxReserve } from "@/lib/calculations";
import { formString } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { assertPermission } from "@/lib/rbac";
import { getTenant } from "@/lib/tenant";
import { toNumber } from "@/lib/utils";
import { taxRecordSchema } from "@/lib/validations";

export async function getTaxData() {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:read");
  const organizationId = tenant.organizationId;
  const year = new Date().getFullYear();
  const [records, estimates] = await Promise.all([
    prisma.taxRecord.findMany({ where: { organizationId, taxYear: year }, orderBy: { recordedAt: "desc" } }),
    prisma.taxEstimate.findMany({ where: { organizationId, taxYear: year }, orderBy: [{ month: "desc" }] })
  ]);

  return {
    records: records.map((record) => ({ ...record, amount: toNumber(record.amount) })),
    estimates: estimates.map((estimate) => ({
      ...estimate,
      federalTax: toNumber(estimate.federalTax),
      californiaTax: toNumber(estimate.californiaTax),
      selfEmploymentTax: toNumber(estimate.selfEmploymentTax),
      monthlyReserve: toNumber(estimate.monthlyReserve),
      quarterlyEstimate: toNumber(estimate.quarterlyEstimate),
      yearEndForecast: toNumber(estimate.yearEndForecast)
    }))
  };
}

export async function createTaxRecord(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const parsed = taxRecordSchema.parse({
    type: formString(formData, "type"),
    description: formString(formData, "description"),
    amount: formString(formData, "amount"),
    taxYear: formString(formData, "taxYear"),
    recordedAt: formString(formData, "recordedAt")
  });

  const record = await prisma.taxRecord.create({
    data: {
      organizationId: tenant.organizationId,
      ...parsed,
      recordedAt: new Date(parsed.recordedAt)
    }
  });

  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.CREATE,
    entity: "TaxRecord",
    entityId: record.id
  });

  revalidatePath("/taxes");
}

export async function generateTaxEstimate(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const taxYear = Number(formString(formData, "taxYear") || new Date().getFullYear());
  const records = await prisma.taxRecord.findMany({ where: { organizationId: tenant.organizationId, taxYear } });

  const totals = records.reduce(
    (acc, record) => {
      const amount = toNumber(record.amount);
      if (record.type === "W2") acc.w2Income += amount;
      if (record.type === "FORM_1099") acc.form1099Income += amount;
      if (record.type === "BUSINESS_INCOME") acc.businessIncome += amount;
      if (record.type === "DEDUCTION") acc.deductions += amount;
      return acc;
    },
    { w2Income: 0, form1099Income: 0, businessIncome: 0, deductions: 0 }
  );

  const estimate = taxReserve(totals);
  const record = await prisma.taxEstimate.upsert({
    where: { organizationId_taxYear_month: { organizationId: tenant.organizationId, taxYear, month: 0 } },
    update: estimate,
    create: {
      organizationId: tenant.organizationId,
      taxYear,
      month: 0,
      ...estimate
    }
  });

  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.CREATE,
    entity: "TaxEstimate",
    entityId: record.id
  });

  revalidatePath("/taxes");
  revalidatePath("/dashboard");
}
