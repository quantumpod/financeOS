import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const databaseTestsEnabled = process.env.RUN_DATABASE_TESTS === "1";
const prisma = new PrismaClient();
const runId = randomUUID();
const externalA = `integration-a-${runId}`;
const externalB = `integration-b-${runId}`;
let organizationA = "";
let organizationB = "";
let accountA = "";
let accountB = "";

describe.runIf(databaseTestsEnabled)("PostgreSQL tenant isolation", () => {
  beforeAll(async () => {
    const [first, second] = await prisma.$transaction([
      prisma.organization.create({ data: { externalId: externalA, name: "Integration Tenant A" } }),
      prisma.organization.create({ data: { externalId: externalB, name: "Integration Tenant B" } })
    ]);
    organizationA = first.id;
    organizationB = second.id;
    const [firstAccount, secondAccount] = await prisma.$transaction([
      prisma.bankAccount.create({ data: { organizationId: organizationA, name: "Tenant A Checking", accountType: "CHECKING", currentBalance: 100 } }),
      prisma.bankAccount.create({ data: { organizationId: organizationB, name: "Tenant B Checking", accountType: "CHECKING", currentBalance: 200 } })
    ]);
    accountA = firstAccount.id;
    accountB = secondAccount.id;
  });

  afterAll(async () => {
    await prisma.organization.deleteMany({ where: { externalId: { in: [externalA, externalB] } } });
    await prisma.$disconnect();
  });

  it("returns only records belonging to the requested organization", async () => {
    const visibleToA = await prisma.bankAccount.findMany({ where: { organizationId: organizationA } });
    expect(visibleToA.map((account) => account.id)).toEqual([accountA]);
    expect(visibleToA.some((account) => account.id === accountB)).toBe(false);
  });

  it("rejects an update when the record id and organization scope do not match", async () => {
    await expect(prisma.bankAccount.update({
      where: { id: accountB, organizationId: organizationA },
      data: { name: "Cross-tenant mutation" }
    })).rejects.toThrow();
    const untouched = await prisma.bankAccount.findUniqueOrThrow({ where: { id: accountB } });
    expect(untouched.name).toBe("Tenant B Checking");
  });
});
