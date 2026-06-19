import { describe, expect, it } from "vitest";
import { signedBankTransactionAmount } from "@/lib/banking-calculations";

describe("bank transaction balance effects", () => {
  it("treats deposits and interest as positive balance changes", () => {
    expect(signedBankTransactionAmount(125, "DEPOSIT")).toBe(125);
    expect(signedBankTransactionAmount(-8, "INTEREST")).toBe(8);
  });

  it("treats withdrawals, fees, and transfers as negative balance changes", () => {
    expect(signedBankTransactionAmount(40, "WITHDRAWAL")).toBe(-40);
    expect(signedBankTransactionAmount(-12, "FEE")).toBe(-12);
    expect(signedBankTransactionAmount(75, "TRANSFER")).toBe(-75);
  });
});
