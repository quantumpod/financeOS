"use server";

import { AuditAction } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import { signedBankTransactionAmount } from "@/lib/banking-calculations";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { formString, optionalFormString } from "@/lib/form";
import { getPlaid } from "@/lib/plaid";
import { syncPlaidConnection } from "@/lib/plaid-sync";
import { prisma } from "@/lib/prisma";
import { assertPermission } from "@/lib/rbac";
import { getTenant } from "@/lib/tenant";
import { toNumber } from "@/lib/utils";
import { bankAccountSchema, bankAccountUpdateSchema, bankTransactionSchema, bankTransactionUpdateSchema } from "@/lib/validations";

export async function getBankingData() {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:read");
  const accounts = await prisma.bankAccount.findMany({
    where: { organizationId: tenant.organizationId, active: true },
    include: { transactions: { orderBy: { postedAt: "desc" }, take: 10 } },
    orderBy: { name: "asc" }
  });

  return accounts.map((account) => ({
    ...account,
    currentBalance: toNumber(account.currentBalance),
    availableBalance: account.availableBalance ? toNumber(account.availableBalance) : null,
    transactions: account.transactions.map((transaction) => ({ ...transaction, amount: toNumber(transaction.amount) }))
  }));
}

export async function getPlaidConnections() {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:read");
  return prisma.plaidConnection.findMany({
    where: { organizationId: tenant.organizationId, active: true },
    select: {
      id: true,
      institutionName: true,
      lastSyncedAt: true,
      _count: { select: { bankAccounts: { where: { active: true } } } }
    },
    orderBy: { createdAt: "desc" }
  });
}

export async function createBankAccount(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const parsed = bankAccountSchema.parse({
    name: formString(formData, "name"),
    institution: optionalFormString(formData, "institution"),
    accountType: formString(formData, "accountType"),
    currentBalance: formString(formData, "currentBalance"),
    availableBalance: optionalFormString(formData, "availableBalance")
  });

  const account = await prisma.bankAccount.create({
    data: {
      organizationId: tenant.organizationId,
      ...parsed
    }
  });

  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.CREATE,
    entity: "BankAccount",
    entityId: account.id
  });

  revalidatePath("/banking");
  revalidatePath("/dashboard");
}

export async function createBankTransaction(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const parsed = bankTransactionSchema.parse({
    bankAccountId: formString(formData, "bankAccountId"),
    amount: formString(formData, "amount"),
    type: formString(formData, "type"),
    description: formString(formData, "description"),
    postedAt: formString(formData, "postedAt"),
    category: optionalFormString(formData, "category")
  });

  const account = await prisma.bankAccount.findFirstOrThrow({
    where: { id: parsed.bankAccountId, organizationId: tenant.organizationId }
  });

  const signedAmount = signedBankTransactionAmount(parsed.amount, parsed.type);

  const transaction = await prisma.$transaction(async (tx) => {
    const created = await tx.bankTransaction.create({
      data: {
        organizationId: tenant.organizationId,
        bankAccountId: account.id,
        amount: signedAmount,
        type: parsed.type,
        description: parsed.description,
        postedAt: new Date(parsed.postedAt),
        category: parsed.category
      }
    });

    await tx.bankAccount.update({
      where: { id: account.id },
      data: { currentBalance: toNumber(account.currentBalance) + signedAmount }
    });

    return created;
  });

  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.CREATE,
    entity: "BankTransaction",
    entityId: transaction.id
  });

  revalidatePath("/banking");
  revalidatePath("/dashboard");
}

export async function updateBankAccount(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const parsed = bankAccountUpdateSchema.parse({
    id: formString(formData, "id"),
    name: formString(formData, "name"),
    institution: optionalFormString(formData, "institution"),
    accountType: formString(formData, "accountType"),
    currentBalance: formString(formData, "currentBalance"),
    availableBalance: optionalFormString(formData, "availableBalance")
  });
  const account = await prisma.bankAccount.update({
    where: { id: parsed.id, organizationId: tenant.organizationId, active: true },
    data: {
      name: parsed.name,
      institution: parsed.institution,
      accountType: parsed.accountType,
      currentBalance: parsed.currentBalance,
      availableBalance: parsed.availableBalance
    }
  });
  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.UPDATE,
    entity: "BankAccount",
    entityId: account.id
  });
  revalidatePath("/banking");
  revalidatePath("/dashboard");
}

export async function deleteBankAccount(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const id = formString(formData, "id");
  const account = await prisma.bankAccount.update({
    where: { id, organizationId: tenant.organizationId, active: true },
    data: { active: false }
  });
  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.DELETE,
    entity: "BankAccount",
    entityId: account.id
  });
  revalidatePath("/banking");
  revalidatePath("/dashboard");
}

export async function updateBankTransaction(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const parsed = bankTransactionUpdateSchema.parse({
    id: formString(formData, "id"),
    bankAccountId: formString(formData, "bankAccountId"),
    amount: formString(formData, "amount"),
    type: formString(formData, "type"),
    description: formString(formData, "description"),
    postedAt: formString(formData, "postedAt"),
    category: optionalFormString(formData, "category")
  });
  const [current, targetAccount] = await Promise.all([
    prisma.bankTransaction.findFirstOrThrow({
      where: { id: parsed.id, organizationId: tenant.organizationId },
      include: { bankAccount: { select: { id: true } } }
    }),
    prisma.bankAccount.findFirstOrThrow({
      where: { id: parsed.bankAccountId, organizationId: tenant.organizationId, active: true }
    })
  ]);
  const nextAmount = signedBankTransactionAmount(parsed.amount, parsed.type);
  const previousAmount = toNumber(current.amount);

  const transaction = await prisma.$transaction(async (tx) => {
    if (current.bankAccountId === targetAccount.id) {
      await tx.bankAccount.update({
        where: { id: targetAccount.id, organizationId: tenant.organizationId },
        data: { currentBalance: { increment: nextAmount - previousAmount } }
      });
    } else {
      await tx.bankAccount.update({
        where: { id: current.bankAccountId, organizationId: tenant.organizationId },
        data: { currentBalance: { increment: -previousAmount } }
      });
      await tx.bankAccount.update({
        where: { id: targetAccount.id, organizationId: tenant.organizationId },
        data: { currentBalance: { increment: nextAmount } }
      });
    }
    return tx.bankTransaction.update({
      where: { id: current.id, organizationId: tenant.organizationId },
      data: {
        bankAccountId: targetAccount.id,
        amount: nextAmount,
        type: parsed.type,
        description: parsed.description,
        postedAt: new Date(parsed.postedAt),
        category: parsed.category
      }
    });
  });
  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.UPDATE,
    entity: "BankTransaction",
    entityId: transaction.id
  });
  revalidatePath("/banking");
  revalidatePath("/dashboard");
}

export async function deleteBankTransaction(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const id = formString(formData, "id");
  const current = await prisma.bankTransaction.findFirstOrThrow({
    where: { id, organizationId: tenant.organizationId }
  });
  await prisma.$transaction([
    prisma.bankAccount.update({
      where: { id: current.bankAccountId, organizationId: tenant.organizationId },
      data: { currentBalance: { increment: -toNumber(current.amount) } }
    }),
    prisma.bankTransaction.delete({
      where: { id: current.id, organizationId: tenant.organizationId }
    })
  ]);
  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.DELETE,
    entity: "BankTransaction",
    entityId: current.id
  });
  revalidatePath("/banking");
  revalidatePath("/dashboard");
}

export async function createPlaidLinkToken() {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const plaid = getPlaid();
  const response = await plaid.linkTokenCreate({
    user: { client_user_id: tenant.userId },
    client_name: "FinanceOS AI",
    products: (process.env.NEXT_PUBLIC_PLAID_PRODUCTS ?? "transactions").split(",") as never,
    country_codes: (process.env.NEXT_PUBLIC_PLAID_COUNTRY_CODES ?? "US").split(",") as never,
    language: "en"
  });

  return response.data.link_token;
}

export async function exchangePlaidPublicToken(publicToken: string, metadata?: { institution?: { institution_id?: string; name?: string } }) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const plaid = getPlaid();
  const response = await plaid.itemPublicTokenExchange({ public_token: publicToken });

  const existing = await prisma.plaidConnection.findUnique({
    where: { itemId: response.data.item_id },
    select: { organizationId: true }
  });
  if (existing && existing.organizationId !== tenant.organizationId) {
    throw new Error("This Plaid item is already connected to another organization.");
  }

  const connection = await prisma.plaidConnection.upsert({
    where: { itemId: response.data.item_id },
    update: {
      accessToken: encryptSecret(response.data.access_token),
      institutionId: metadata?.institution?.institution_id,
      institutionName: metadata?.institution?.name,
      active: true
    },
    create: {
      organizationId: tenant.organizationId,
      itemId: response.data.item_id,
      accessToken: encryptSecret(response.data.access_token),
      institutionId: metadata?.institution?.institution_id,
      institutionName: metadata?.institution?.name
    }
  });

  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.CREATE,
    entity: "PlaidConnection",
    entityId: connection.id,
    metadata: { institution: metadata?.institution?.name }
  });

  const syncResult = await syncPlaidConnection(connection.id, tenant.organizationId);

  revalidatePath("/banking");
  revalidatePath("/dashboard");
  return syncResult;
}

export async function syncPlaidConnectionAction(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const connectionId = formString(formData, "connectionId");
  const result = await syncPlaidConnection(connectionId, tenant.organizationId);
  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.UPDATE,
    entity: "PlaidConnection",
    entityId: connectionId,
    metadata: result
  });
  revalidatePath("/banking");
  revalidatePath("/dashboard");
}

export async function disconnectPlaidConnection(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "finance:write");
  const connectionId = formString(formData, "connectionId");
  const connection = await prisma.plaidConnection.findFirstOrThrow({
    where: { id: connectionId, organizationId: tenant.organizationId, active: true }
  });
  await getPlaid().itemRemove({ access_token: decryptSecret(connection.accessToken) });
  await prisma.$transaction([
    prisma.plaidConnection.update({
      where: { id: connection.id, organizationId: tenant.organizationId },
      data: { active: false }
    }),
    prisma.bankAccount.updateMany({
      where: { organizationId: tenant.organizationId, plaidConnectionId: connection.id },
      data: { active: false }
    })
  ]);
  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.DELETE,
    entity: "PlaidConnection",
    entityId: connection.id
  });
  revalidatePath("/banking");
  revalidatePath("/dashboard");
}
