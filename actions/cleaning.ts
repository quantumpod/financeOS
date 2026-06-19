"use server";

import { AuditAction, Weekday } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import { officePayPeriodCalculation, officeRevenueForecast, semiMonthlyPayPeriod } from "@/lib/calculations";
import { formString, formStringArray, optionalFormString } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { assertPermission } from "@/lib/rbac";
import { getTenant } from "@/lib/tenant";
import { toNumber } from "@/lib/utils";
import { officeClientSchema, officeClientUpdateSchema, officePayPeriodSchema } from "@/lib/validations";

export async function getCleaningData() {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:read");
  const offices = await prisma.officeClient.findMany({
    where: { organizationId: tenant.organizationId, active: true },
    include: {
      schedules: { where: { isActive: true }, orderBy: { startsAt: "asc" } },
      revenue: { orderBy: { serviceDate: "desc" }, take: 12 }
    },
    orderBy: { name: "asc" }
  });

  return offices.map((office) => {
    const dailyRate = toNumber(office.dailyRate);
    const forecast = officeRevenueForecast(dailyRate, office.serviceDays.length);
    return {
      ...office,
      dailyRate,
      ...forecast,
      revenue: office.revenue.map((item) => ({ ...item, amount: toNumber(item.amount) }))
    };
  });
}

export async function getOfficePayPeriods() {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:read");
  const periods = await prisma.officePayPeriod.findMany({
    where: { organizationId: tenant.organizationId, officeClient: { active: true } },
    include: { officeClient: { select: { name: true } } },
    orderBy: { payDate: "desc" },
    take: 24
  });

  return periods.map((period) => ({
    ...period,
    expectedAmount: toNumber(period.expectedAmount)
  }));
}

export async function getCleaningTransactionHistory() {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:read");
  const [revenue, payPeriods] = await Promise.all([
    prisma.officeRevenue.findMany({
      where: { organizationId: tenant.organizationId, officeClient: { active: true } },
      include: { officeClient: { select: { name: true } } },
      orderBy: { serviceDate: "desc" }
    }),
    prisma.officePayPeriod.findMany({
      where: { organizationId: tenant.organizationId, officeClient: { active: true } },
      include: { officeClient: { select: { name: true } } },
      orderBy: { payDate: "desc" }
    })
  ]);

  const serviceRevenue = revenue.map((entry) => ({
    id: `revenue-${entry.id}`,
    sourceId: entry.id,
    type: "SERVICE_REVENUE" as const,
    date: entry.serviceDate,
    officeName: entry.officeClient.name,
    amount: toNumber(entry.amount),
    status: entry.paidAt ? "Paid" : "Recorded",
    details: entry.notes ?? "Service revenue recorded"
  }));
  const projectedPayments = payPeriods.map((entry) => ({
    id: `pay-period-${entry.id}`,
    sourceId: entry.id,
    type: "PAY_PROJECTION" as const,
    date: entry.payDate,
    officeName: entry.officeClient.name,
    amount: toNumber(entry.expectedAmount),
    status: "Projected",
    details: `${entry.scheduledDays} scheduled · ${entry.unworkedDays} not worked · ${entry.madeUpDays} made up · ${entry.billableDays} billable${entry.notes ? ` · ${entry.notes}` : ""}`
  }));

  return [...serviceRevenue, ...projectedPayments].sort((left, right) => right.date.getTime() - left.date.getTime());
}

export async function calculateOfficePayPeriod(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");

  const parsed = officePayPeriodSchema.parse({
    officeClientId: formString(formData, "officeClientId"),
    month: formString(formData, "month"),
    period: formString(formData, "period"),
    unworkedDays: formString(formData, "unworkedDays"),
    madeUpDays: formString(formData, "madeUpDays"),
    notes: optionalFormString(formData, "notes")
  });
  const office = await prisma.officeClient.findFirstOrThrow({
    where: { id: parsed.officeClientId, organizationId: tenant.organizationId }
  });
  const dates = semiMonthlyPayPeriod(parsed.month, parsed.period);
  const result = officePayPeriodCalculation({
    dailyRate: toNumber(office.dailyRate),
    serviceDays: office.serviceDays,
    periodStart: dates.periodStart,
    periodEnd: dates.periodEnd,
    unworkedDays: parsed.unworkedDays,
    madeUpDays: parsed.madeUpDays
  });
  const existing = await prisma.officePayPeriod.findUnique({
    where: { officeClientId_payDate: { officeClientId: office.id, payDate: dates.payDate } },
    select: { id: true }
  });
  const payPeriod = await prisma.officePayPeriod.upsert({
    where: { officeClientId_payDate: { officeClientId: office.id, payDate: dates.payDate } },
    create: {
      organizationId: tenant.organizationId,
      officeClientId: office.id,
      ...dates,
      ...result,
      unworkedDays: parsed.unworkedDays,
      madeUpDays: parsed.madeUpDays,
      notes: parsed.notes
    },
    update: {
      ...dates,
      ...result,
      unworkedDays: parsed.unworkedDays,
      madeUpDays: parsed.madeUpDays,
      notes: parsed.notes
    }
  });

  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: existing ? AuditAction.UPDATE : AuditAction.CREATE,
    entity: "OfficePayPeriod",
    entityId: payPeriod.id
  });

  revalidatePath("/cleaning");
  revalidatePath("/dashboard");
}

export async function createOfficeClient(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");

  const parsed = officeClientSchema.parse({
    name: formString(formData, "name"),
    address: formString(formData, "address"),
    dailyRate: formString(formData, "dailyRate"),
    frequency: formString(formData, "frequency"),
    serviceDays: formStringArray(formData, "serviceDays"),
    notes: optionalFormString(formData, "notes")
  });

  const office = await prisma.officeClient.create({
    data: {
      organizationId: tenant.organizationId,
      name: parsed.name,
      address: parsed.address,
      dailyRate: parsed.dailyRate,
      frequency: parsed.frequency,
      serviceDays: parsed.serviceDays as Weekday[],
      notes: parsed.notes,
      schedules: {
        create: {
          organizationId: tenant.organizationId,
          startsAt: new Date(),
          serviceDays: parsed.serviceDays as Weekday[],
          recurrenceRule: `FREQ=${parsed.frequency}`,
          isActive: true
        }
      }
    }
  });

  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.CREATE,
    entity: "OfficeClient",
    entityId: office.id
  });

  revalidatePath("/cleaning");
  revalidatePath("/dashboard");
}

export async function addOfficeRevenue(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const officeClientId = formString(formData, "officeClientId");
  const office = await prisma.officeClient.findFirstOrThrow({
    where: { id: officeClientId, organizationId: tenant.organizationId }
  });

  const revenue = await prisma.officeRevenue.create({
    data: {
      organizationId: tenant.organizationId,
      officeClientId,
      serviceDate: new Date(formString(formData, "serviceDate")),
      amount: formString(formData, "amount") || office.dailyRate,
      notes: optionalFormString(formData, "notes")
    }
  });

  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.CREATE,
    entity: "OfficeRevenue",
    entityId: revenue.id
  });

  revalidatePath("/cleaning");
  revalidatePath("/dashboard");
}

export async function updateOfficeClient(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const parsed = officeClientUpdateSchema.parse({
    id: formString(formData, "id"),
    name: formString(formData, "name"),
    address: formString(formData, "address"),
    dailyRate: formString(formData, "dailyRate"),
    frequency: formString(formData, "frequency"),
    serviceDays: formStringArray(formData, "serviceDays"),
    notes: optionalFormString(formData, "notes")
  });
  const office = await prisma.officeClient.findFirstOrThrow({
    where: { id: parsed.id, organizationId: tenant.organizationId, active: true }
  });

  await prisma.$transaction([
    prisma.officeClient.update({
      where: { id: office.id, organizationId: tenant.organizationId },
      data: {
        name: parsed.name,
        address: parsed.address,
        dailyRate: parsed.dailyRate,
        frequency: parsed.frequency,
        serviceDays: parsed.serviceDays as Weekday[],
        notes: parsed.notes
      }
    }),
    prisma.officeSchedule.updateMany({
      where: { officeClientId: office.id, organizationId: tenant.organizationId, isActive: true },
      data: {
        serviceDays: parsed.serviceDays as Weekday[],
        recurrenceRule: `FREQ=${parsed.frequency}`
      }
    })
  ]);

  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.UPDATE,
    entity: "OfficeClient",
    entityId: office.id
  });
  revalidatePath("/cleaning");
  revalidatePath("/dashboard");
}

export async function deleteOfficeRevenue(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const id = formString(formData, "id");
  const revenue = await prisma.officeRevenue.findFirstOrThrow({
    where: { id, organizationId: tenant.organizationId }
  });
  await prisma.officeRevenue.delete({
    where: { id: revenue.id, organizationId: tenant.organizationId }
  });
  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.DELETE,
    entity: "OfficeRevenue",
    entityId: revenue.id
  });
  revalidatePath("/cleaning");
  revalidatePath("/dashboard");
}

export async function deleteOfficeClient(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const id = formString(formData, "id");

  const office = await prisma.officeClient.findFirstOrThrow({
    where: { id, organizationId: tenant.organizationId, active: true }
  });
  await prisma.$transaction([
    prisma.officeClient.update({
      where: { id: office.id, organizationId: tenant.organizationId },
      data: { active: false }
    }),
    prisma.officeSchedule.updateMany({
      where: { officeClientId: office.id, organizationId: tenant.organizationId },
      data: { isActive: false, endsAt: new Date() }
    })
  ]);

  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.DELETE,
    entity: "OfficeClient",
    entityId: id
  });

  revalidatePath("/cleaning");
  revalidatePath("/dashboard");
}
