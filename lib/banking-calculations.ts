import type { BankTransactionType } from "@prisma/client";

export function signedBankTransactionAmount(amount: number, type: BankTransactionType) {
  const absoluteAmount = Math.abs(amount);
  return type === "DEPOSIT" || type === "INTEREST" ? absoluteAmount : -absoluteAmount;
}
