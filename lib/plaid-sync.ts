import type { AccountBase, Transaction } from "plaid";
import type { BankAccountType, BankTransactionType } from "@prisma/client";
import { decryptSecret } from "@/lib/crypto";
import { getPlaid } from "@/lib/plaid";
import { prisma } from "@/lib/prisma";

export function plaidAccountType(account: Pick<AccountBase, "type" | "subtype">): BankAccountType {
  const type = String(account.type);
  const subtype = String(account.subtype ?? "");
  if (type === "credit") return "CREDIT";
  if (subtype === "business") return "BUSINESS";
  if (subtype === "checking") return "CHECKING";
  if (subtype === "savings" || subtype === "money market" || subtype === "cash management") return "SAVINGS";
  return "OTHER";
}

export function plaidTransactionType(transaction: Pick<Transaction, "amount" | "personal_finance_category" | "category">): BankTransactionType {
  const category = transaction.personal_finance_category?.primary ?? transaction.category?.[0] ?? "";
  if (category.includes("BANK_FEES")) return "FEE";
  if (category.includes("INTEREST_EARNED")) return "INTEREST";
  if (category.includes("TRANSFER")) return "TRANSFER";
  return transaction.amount < 0 ? "DEPOSIT" : "WITHDRAWAL";
}

export function plaidTransactionAmount(amount: number) {
  return -amount;
}

function plaidBalance(account: AccountBase) {
  const current = account.balances.current ?? account.balances.available ?? 0;
  return account.type === "credit" ? -Math.abs(current) : current;
}

function transactionDate(transaction: Transaction) {
  return new Date(`${transaction.date}T12:00:00.000Z`);
}

export async function syncPlaidConnection(connectionId: string, organizationId: string) {
  const connection = await prisma.plaidConnection.findFirstOrThrow({
    where: { id: connectionId, organizationId, active: true }
  });
  const accessToken = decryptSecret(connection.accessToken);
  const plaid = getPlaid();
  const accountsResponse = await plaid.accountsGet({ access_token: accessToken });

  const added: Transaction[] = [];
  const modified: Transaction[] = [];
  const removedIds: string[] = [];
  let cursor = connection.cursor ?? undefined;
  let hasMore = true;

  while (hasMore) {
    const response = await plaid.transactionsSync({
      access_token: accessToken,
      cursor,
      count: 500,
      options: { include_personal_finance_category: true }
    });
    added.push(...response.data.added);
    modified.push(...response.data.modified);
    removedIds.push(...response.data.removed.map((transaction) => transaction.transaction_id));
    cursor = response.data.next_cursor;
    hasMore = response.data.has_more;
  }

  const result = await prisma.$transaction(async (tx) => {
    await tx.bankAccount.updateMany({
      where: { organizationId, plaidConnectionId: connection.id },
      data: { active: false }
    });

    const accountIds = new Map<string, string>();
    for (const account of accountsResponse.data.accounts) {
      const accountType = plaidAccountType(account);
      const saved = await tx.bankAccount.upsert({
        where: {
          plaidConnectionId_externalId: {
            plaidConnectionId: connection.id,
            externalId: account.account_id
          }
        },
        update: {
          name: account.name,
          institution: connection.institutionName,
          accountType,
          mask: account.mask,
          currentBalance: plaidBalance(account),
          availableBalance: account.balances.available,
          active: true
        },
        create: {
          organizationId,
          plaidConnectionId: connection.id,
          externalId: account.account_id,
          name: account.name,
          institution: connection.institutionName,
          accountType,
          mask: account.mask,
          currentBalance: plaidBalance(account),
          availableBalance: account.balances.available
        }
      });
      accountIds.set(account.account_id, saved.id);
    }

    for (const transaction of [...added, ...modified]) {
      const bankAccountId = accountIds.get(transaction.account_id);
      if (!bankAccountId) continue;
      const data = {
        organizationId,
        bankAccountId,
        amount: plaidTransactionAmount(transaction.amount),
        type: plaidTransactionType(transaction),
        description: transaction.merchant_name ?? transaction.name,
        postedAt: transactionDate(transaction),
        category: transaction.personal_finance_category?.primary ?? transaction.category?.[0],
        pending: transaction.pending
      };
      await tx.bankTransaction.upsert({
        where: { externalId: transaction.transaction_id },
        update: data,
        create: { externalId: transaction.transaction_id, ...data }
      });
    }

    const removed = removedIds.length
      ? await tx.bankTransaction.deleteMany({
          where: { organizationId, externalId: { in: removedIds } }
        })
      : { count: 0 };
    await tx.plaidConnection.update({
      where: { id: connection.id, organizationId },
      data: { cursor: cursor ?? connection.cursor, lastSyncedAt: new Date() }
    });
    return { accounts: accountIds.size, added: added.length, modified: modified.length, removed: removed.count };
  });

  return result;
}
