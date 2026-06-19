import { AccountSubtype, AccountType, type Transaction } from "plaid";
import { describe, expect, it } from "vitest";
import { stripeSubscriptionStatus } from "@/lib/billing-calculations";
import { plaidAccountType, plaidTransactionAmount, plaidTransactionType } from "@/lib/plaid-sync";

describe("provider synchronization mappings", () => {
  it("maps Plaid account types into FinanceOS account types", () => {
    expect(plaidAccountType({ type: AccountType.Depository, subtype: AccountSubtype.Checking })).toBe("CHECKING");
    expect(plaidAccountType({ type: AccountType.Depository, subtype: AccountSubtype.Savings })).toBe("SAVINGS");
    expect(plaidAccountType({ type: AccountType.Credit, subtype: null })).toBe("CREDIT");
  });

  it("inverts Plaid outflow conventions for local cash flow", () => {
    expect(plaidTransactionAmount(45)).toBe(-45);
    expect(plaidTransactionAmount(-1250)).toBe(1250);
  });

  it("maps enriched Plaid categories into local transaction types", () => {
    const transaction = (amount: number, primary: string) => ({
      amount,
      category: null,
      personal_finance_category: { primary }
    }) as Pick<Transaction, "amount" | "category" | "personal_finance_category">;
    expect(plaidTransactionType(transaction(12, "BANK_FEES"))).toBe("FEE");
    expect(plaidTransactionType(transaction(-5, "INCOME_INTEREST_EARNED"))).toBe("INTEREST");
    expect(plaidTransactionType(transaction(200, "TRANSFER_OUT"))).toBe("TRANSFER");
    expect(plaidTransactionType(transaction(-900, "INCOME_WAGES"))).toBe("DEPOSIT");
  });

  it("normalizes Stripe lifecycle statuses", () => {
    expect(stripeSubscriptionStatus("trialing")).toBe("TRIALING");
    expect(stripeSubscriptionStatus("active")).toBe("ACTIVE");
    expect(stripeSubscriptionStatus("past_due")).toBe("PAST_DUE");
    expect(stripeSubscriptionStatus("unpaid")).toBe("CANCELED");
    expect(stripeSubscriptionStatus("paused")).toBe("INCOMPLETE");
  });
});
