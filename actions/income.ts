"use server";

import { AuditAction } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import {
  automaticEmploymentMonthForecast,
  nextPaycheckDate,
  paycheckProjection,
  semiMonthlyEmploymentPeriod
} from "@/lib/calculations";
import { formString, optionalFormString } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { assertPermission } from "@/lib/rbac";
import { getTenant } from "@/lib/tenant";
import { toNumber } from "@/lib/utils";
import { employmentPaySettingsSchema, employmentSchema, paycheckProjectionSchema } from "@/lib/validations";

export async function getIncomeData() {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:read");
  const employment = await prisma.employmentIncome.findMany({
    where: { organizationId: tenant.organizationId, endDate: null },
    include: { paychecks: { orderBy: { payDate: "desc" }, take: 6 } },
    orderBy: { createdAt: "desc" }
  });

  return employment.map((income) => {
    const cashPayment = income.paymentMethod === "CASH";
    const forecast = automaticEmploymentMonthForecast({
      hourlyRate: toNumber(income.hourlyRate),
      hoursPerDay: toNumber(income.hoursPerDay),
      daysWorked: income.daysWorked,
      paySchedule: income.paySchedule,
      federalIncomeTaxRate: cashPayment ? 0 : toNumber(income.federalIncomeTaxRate),
      socialSecurityTaxRate: cashPayment ? 0 : toNumber(income.socialSecurityTaxRate),
      medicareTaxRate: cashPayment ? 0 : toNumber(income.medicareTaxRate),
      californiaStateIncomeTaxRate: cashPayment ? 0 : toNumber(income.californiaStateIncomeTaxRate),
      californiaStateDiTaxRate: cashPayment ? 0 : toNumber(income.californiaStateDiTaxRate),
      otherDeductions: cashPayment ? 0 : toNumber(income.otherDeductions)
    });
    return {
      ...income,
      hourlyRate: toNumber(income.hourlyRate),
      hoursPerDay: toNumber(income.hoursPerDay),
      federalIncomeTaxRate: cashPayment ? 0 : toNumber(income.federalIncomeTaxRate),
      socialSecurityTaxRate: cashPayment ? 0 : toNumber(income.socialSecurityTaxRate),
      medicareTaxRate: cashPayment ? 0 : toNumber(income.medicareTaxRate),
      californiaStateIncomeTaxRate: cashPayment ? 0 : toNumber(income.californiaStateIncomeTaxRate),
      californiaStateDiTaxRate: cashPayment ? 0 : toNumber(income.californiaStateDiTaxRate),
      ...forecast,
      paychecks: income.paychecks.map((paycheck) => ({
        ...paycheck,
        grossAmount: toNumber(paycheck.grossAmount),
        netAmount: toNumber(paycheck.netAmount),
        hoursWorked: toNumber(paycheck.hoursWorked),
        regularHours: toNumber(paycheck.regularHours),
        extraHours: toNumber(paycheck.extraHours),
        federalIncomeTax: toNumber(paycheck.federalIncomeTax),
        socialSecurityTax: toNumber(paycheck.socialSecurityTax),
        medicareTax: toNumber(paycheck.medicareTax),
        californiaStateIncomeTax: toNumber(paycheck.californiaStateIncomeTax),
        californiaStateDiTax: toNumber(paycheck.californiaStateDiTax),
        otherDeductions: toNumber(paycheck.otherDeductions)
      })),
      nextPaycheck: nextPaycheckDate(income.paySchedule)
    };
  });
}

export async function createEmploymentIncome(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");

  const parsed = employmentSchema.parse({
    employerName: formString(formData, "employerName"),
    hourlyRate: formString(formData, "hourlyRate"),
    hoursPerDay: formString(formData, "hoursPerDay"),
    paymentMethod: formString(formData, "paymentMethod"),
    paySchedule: formString(formData, "paySchedule"),
    federalIncomeTaxRate: formString(formData, "federalIncomeTaxRate"),
    socialSecurityTaxRate: formString(formData, "socialSecurityTaxRate"),
    medicareTaxRate: formString(formData, "medicareTaxRate"),
    californiaStateIncomeTaxRate: formString(formData, "californiaStateIncomeTaxRate"),
    californiaStateDiTaxRate: formString(formData, "californiaStateDiTaxRate"),
    otherDeductions: formString(formData, "otherDeductions"),
    notes: optionalFormString(formData, "notes")
  });

  const result = await prisma.$transaction(async (tx) => {
    const source = await tx.incomeSource.create({
      data: {
        organizationId: tenant.organizationId,
        name: parsed.employerName,
        kind: "EMPLOYMENT",
        notes: parsed.notes
      }
    });

    return tx.employmentIncome.create({
      data: {
        organizationId: tenant.organizationId,
        incomeSourceId: source.id,
        employerName: parsed.employerName,
        hourlyRate: parsed.hourlyRate,
        hoursPerDay: parsed.hoursPerDay,
        daysWorked: 10,
        paymentMethod: parsed.paymentMethod,
        paySchedule: parsed.paySchedule,
        federalIncomeTaxRate: parsed.paymentMethod === "CASH" ? 0 : parsed.federalIncomeTaxRate,
        socialSecurityTaxRate: parsed.paymentMethod === "CASH" ? 0 : parsed.socialSecurityTaxRate,
        medicareTaxRate: parsed.paymentMethod === "CASH" ? 0 : parsed.medicareTaxRate,
        californiaStateIncomeTaxRate: parsed.paymentMethod === "CASH" ? 0 : parsed.californiaStateIncomeTaxRate,
        californiaStateDiTaxRate: parsed.paymentMethod === "CASH" ? 0 : parsed.californiaStateDiTaxRate,
        otherDeductions: parsed.paymentMethod === "CASH" ? 0 : parsed.otherDeductions,
        notes: parsed.notes
      }
    });
  });

  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.CREATE,
    entity: "EmploymentIncome",
    entityId: result.id
  });

  revalidatePath("/income");
  revalidatePath("/dashboard");
}

export async function createPaycheckProjection(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const parsed = paycheckProjectionSchema.parse({
    employmentIncomeId: formString(formData, "employmentIncomeId"),
    payDate: formString(formData, "payDate"),
    regularHours: formString(formData, "regularHours"),
    extraHours: formString(formData, "extraHours"),
    notes: optionalFormString(formData, "notes")
  });
  const employment = await prisma.employmentIncome.findFirstOrThrow({
    where: { id: parsed.employmentIncomeId, organizationId: tenant.organizationId }
  });
  const period = semiMonthlyEmploymentPeriod(new Date(`${parsed.payDate}T12:00:00`));
  const hoursWorked = parsed.regularHours + parsed.extraHours;
  const projection = paycheckProjection({
    hourlyRate: toNumber(employment.hourlyRate),
    hoursPerDay: toNumber(employment.hoursPerDay),
    daysWorked: period.regularDays,
    hoursWorked,
    federalIncomeTaxRate: employment.paymentMethod === "CASH" ? 0 : toNumber(employment.federalIncomeTaxRate),
    socialSecurityTaxRate: employment.paymentMethod === "CASH" ? 0 : toNumber(employment.socialSecurityTaxRate),
    medicareTaxRate: employment.paymentMethod === "CASH" ? 0 : toNumber(employment.medicareTaxRate),
    californiaStateIncomeTaxRate: employment.paymentMethod === "CASH" ? 0 : toNumber(employment.californiaStateIncomeTaxRate),
    californiaStateDiTaxRate: employment.paymentMethod === "CASH" ? 0 : toNumber(employment.californiaStateDiTaxRate),
    otherDeductions: employment.paymentMethod === "CASH" ? 0 : toNumber(employment.otherDeductions)
  });
  const paycheck = await prisma.paycheck.create({
    data: {
      organizationId: tenant.organizationId,
      employmentIncomeId: employment.id,
      payDate: period.payDate,
      daysWorked: period.regularDays,
      regularDays: period.regularDays,
      extraDays: 0,
      hoursWorked: projection.hoursWorked,
      regularHours: parsed.regularHours,
      extraHours: parsed.extraHours,
      grossAmount: projection.grossAmount,
      netAmount: projection.netAmount,
      federalIncomeTax: projection.federalIncomeTax,
      socialSecurityTax: projection.socialSecurityTax,
      medicareTax: projection.medicareTax,
      californiaStateIncomeTax: projection.californiaStateIncomeTax,
      californiaStateDiTax: projection.californiaStateDiTax,
      otherDeductions: projection.otherDeductions,
      paymentMethod: employment.paymentMethod,
      projected: true,
      notes: parsed.notes
    }
  });

  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.CREATE,
    entity: "PaycheckProjection",
    entityId: paycheck.id
  });

  revalidatePath("/income");
  revalidatePath("/dashboard");
}

export async function updateEmploymentPaySettings(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const parsed = employmentPaySettingsSchema.parse({
    id: formString(formData, "id"),
    employerName: formString(formData, "employerName"),
    hourlyRate: formString(formData, "hourlyRate"),
    hoursPerDay: formString(formData, "hoursPerDay"),
    paymentMethod: formString(formData, "paymentMethod"),
    paySchedule: formString(formData, "paySchedule"),
    federalIncomeTaxRate: formString(formData, "federalIncomeTaxRate"),
    socialSecurityTaxRate: formString(formData, "socialSecurityTaxRate"),
    medicareTaxRate: formString(formData, "medicareTaxRate"),
    californiaStateIncomeTaxRate: formString(formData, "californiaStateIncomeTaxRate"),
    californiaStateDiTaxRate: formString(formData, "californiaStateDiTaxRate"),
    otherDeductions: formString(formData, "otherDeductions"),
    notes: optionalFormString(formData, "notes")
  });
  const current = await prisma.employmentIncome.findFirstOrThrow({
    where: { id: parsed.id, organizationId: tenant.organizationId, endDate: null }
  });
  const employment = await prisma.$transaction(async (tx) => {
    await tx.incomeSource.update({
      where: { id: current.incomeSourceId, organizationId: tenant.organizationId },
      data: { name: parsed.employerName, notes: parsed.notes }
    });
    return tx.employmentIncome.update({
      where: { id: current.id, organizationId: tenant.organizationId },
      data: {
        employerName: parsed.employerName,
        hourlyRate: parsed.hourlyRate,
        hoursPerDay: parsed.hoursPerDay,
        paymentMethod: parsed.paymentMethod,
        paySchedule: parsed.paySchedule,
        federalIncomeTaxRate: parsed.paymentMethod === "CASH" ? 0 : parsed.federalIncomeTaxRate,
        socialSecurityTaxRate: parsed.paymentMethod === "CASH" ? 0 : parsed.socialSecurityTaxRate,
        medicareTaxRate: parsed.paymentMethod === "CASH" ? 0 : parsed.medicareTaxRate,
        californiaStateIncomeTaxRate: parsed.paymentMethod === "CASH" ? 0 : parsed.californiaStateIncomeTaxRate,
        californiaStateDiTaxRate: parsed.paymentMethod === "CASH" ? 0 : parsed.californiaStateDiTaxRate,
        otherDeductions: parsed.paymentMethod === "CASH" ? 0 : parsed.otherDeductions,
        notes: parsed.notes
      }
    });
  });

  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.UPDATE,
    entity: "EmploymentIncome",
    entityId: employment.id
  });

  revalidatePath("/income");
  revalidatePath("/dashboard");
}

export async function deleteEmploymentIncome(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const id = formString(formData, "id");

  const record = await prisma.employmentIncome.findFirstOrThrow({
    where: { id, organizationId: tenant.organizationId }
  });

  const archivedAt = new Date();
  await prisma.$transaction([
    prisma.employmentIncome.update({
      where: { id: record.id, organizationId: tenant.organizationId },
      data: { endDate: archivedAt }
    }),
    prisma.incomeSource.update({
      where: { id: record.incomeSourceId, organizationId: tenant.organizationId },
      data: { active: false }
    })
  ]);
  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.DELETE,
    entity: "EmploymentIncome",
    entityId: id
  });

  revalidatePath("/income");
  revalidatePath("/dashboard");
}
