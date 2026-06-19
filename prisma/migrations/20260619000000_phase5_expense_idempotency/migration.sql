ALTER TABLE "Expense" ADD COLUMN "clientMutationId" TEXT;

CREATE UNIQUE INDEX "Expense_organizationId_clientMutationId_key"
ON "Expense"("organizationId", "clientMutationId");
