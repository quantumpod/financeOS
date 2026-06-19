-- Add stable provider identifiers for idempotent Plaid synchronization.
ALTER TABLE "BankAccount" ADD COLUMN "externalId" TEXT;
ALTER TABLE "BankTransaction" ADD COLUMN "externalId" TEXT;
ALTER TABLE "PlaidConnection" ADD COLUMN "lastSyncedAt" TIMESTAMP(3);

CREATE INDEX "BankAccount_plaidConnectionId_idx" ON "BankAccount"("plaidConnectionId");
CREATE UNIQUE INDEX "BankAccount_plaidConnectionId_externalId_key" ON "BankAccount"("plaidConnectionId", "externalId");
CREATE UNIQUE INDEX "BankTransaction_externalId_key" ON "BankTransaction"("externalId");
