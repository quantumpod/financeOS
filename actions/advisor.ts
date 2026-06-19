"use server";

import { AuditAction } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import { advisorResultJsonSchema, advisorResultSchema } from "@/lib/ai-schemas";
import { formString } from "@/lib/form";
import { getOpenAI, openAIAdvisorModel } from "@/lib/openai";
import { prisma } from "@/lib/prisma";
import { assertPermission } from "@/lib/rbac";
import { getTenant } from "@/lib/tenant";
import { toNumber } from "@/lib/utils";
import { advisorQuestionSchema } from "@/lib/validations";

async function buildFinancialSnapshot(organizationId: string) {
  const [bankAccounts, cards, loans, expenses, employment, officeRevenue, taxEstimate, goals] = await Promise.all([
    prisma.bankAccount.findMany({ where: { organizationId, active: true } }),
    prisma.creditCard.findMany({ where: { organizationId, active: true } }),
    prisma.loan.findMany({ where: { organizationId, active: true } }),
    prisma.expense.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.employmentIncome.findMany({ where: { organizationId, endDate: null } }),
    prisma.officeRevenue.findMany({ where: { organizationId }, orderBy: { serviceDate: "desc" }, take: 50 }),
    prisma.taxEstimate.findFirst({ where: { organizationId }, orderBy: [{ taxYear: "desc" }, { month: "desc" }] }),
    prisma.financialGoal.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" }, take: 10 })
  ]);

  return {
    cash: bankAccounts.reduce((sum, account) => sum + toNumber(account.currentBalance), 0),
    creditCardDebt: cards.reduce((sum, card) => sum + toNumber(card.currentBalance), 0),
    loanDebt: loans.reduce((sum, loan) => sum + toNumber(loan.balance), 0),
    monthlyEmploymentIncome: employment.reduce(
      (sum, item) => sum + toNumber(item.hourlyRate) * toNumber(item.hoursPerDay) * item.daysWorked,
      0
    ),
    recentBusinessRevenue: officeRevenue.reduce((sum, item) => sum + toNumber(item.amount), 0),
    recentExpenses: expenses.reduce((sum, item) => sum + toNumber(item.amount), 0),
    taxReserve: taxEstimate ? toNumber(taxEstimate.monthlyReserve) : 0,
    goals: goals.map((goal) => ({
      name: goal.name,
      type: goal.type,
      targetAmount: toNumber(goal.targetAmount),
      currentAmount: toNumber(goal.currentAmount),
      targetDate: goal.targetDate
    })),
    debts: [
      ...cards.map((card) => ({
        kind: "credit-card",
        name: card.cardName,
        balance: toNumber(card.currentBalance),
        apr: toNumber(card.apr),
        minimumPayment: toNumber(card.minimumPayment)
      })),
      ...loans.map((loan) => ({
        kind: "loan",
        name: loan.customLender ?? loan.provider,
        balance: toNumber(loan.balance),
        apr: toNumber(loan.interestRate),
        minimumPayment: toNumber(loan.monthlyPayment)
      }))
    ]
  };
}

export async function getAdvisorData() {
  const tenant = await getTenant();
  assertPermission(tenant.role, "advisor:write");
  const { organizationId, userId } = tenant;
  return prisma.aIConversation.findMany({
    where: { organizationId, userId },
    include: { messages: { orderBy: { createdAt: "asc" } }, recommendations: true },
    orderBy: { updatedAt: "desc" },
    take: 10
  });
}

export async function askAdvisor(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "advisor:write");
  const parsed = advisorQuestionSchema.parse(Object.fromEntries(formData));
  const snapshot = await buildFinancialSnapshot(tenant.organizationId);
  const conversation =
    parsed.conversationId
      ? await prisma.aIConversation.findFirstOrThrow({
          where: { id: parsed.conversationId, organizationId: tenant.organizationId, userId: tenant.userId }
        })
      : await prisma.aIConversation.create({
          data: {
            organizationId: tenant.organizationId,
            userId: tenant.userId,
            title: parsed.question.slice(0, 80)
          }
        });

  const previousMessages = await prisma.aIMessage.findMany({
    where: { conversationId: conversation.id, organizationId: tenant.organizationId },
    orderBy: { createdAt: "desc" },
    take: 12
  });

  await prisma.aIMessage.create({
    data: {
      organizationId: tenant.organizationId,
      conversationId: conversation.id,
      role: "USER",
      content: parsed.question
    }
  });

  const client = getOpenAI();
  const response = await client.responses.create({
    model: openAIAdvisorModel,
    instructions:
      "You are FinanceOS AI, a cautious financial planning assistant. Use only the supplied workspace data, distinguish facts from estimates, prioritize solvency, tax reserves, high-interest debt, and emergency savings, and never claim to be a licensed financial advisor. Return concise actionable guidance.",
    input: [
      ...previousMessages.reverse().map((message) => ({
        role: message.role === "ASSISTANT" ? "assistant" as const : "user" as const,
        content: message.content
      })),
      {
        role: "user",
        content: JSON.stringify({ question: parsed.question, currentFinancialSnapshot: snapshot })
      }
    ],
    text: {
      format: {
        type: "json_schema",
        name: "financeos_advisor_recommendation",
        strict: true,
        schema: advisorResultJsonSchema as unknown as Record<string, unknown>
      }
    },
    metadata: { organizationId: tenant.organizationId, conversationId: conversation.id }
  });

  const result = advisorResultSchema.parse(JSON.parse(response.output_text || "{}"));

  const message = await prisma.aIMessage.create({
    data: {
      organizationId: tenant.organizationId,
      conversationId: conversation.id,
      role: "ASSISTANT",
      content: result.answer,
      metadata: { model: openAIAdvisorModel, responseId: response.id, actions: result.actions }
    }
  });

  await prisma.aIRecommendation.create({
    data: {
      organizationId: tenant.organizationId,
      conversationId: conversation.id,
      title: result.title,
      body: result.answer,
      impactCents: result.impactCents,
      metadata: { sourceMessageId: message.id, responseId: response.id, actions: result.actions, snapshot }
    }
  });

  await prisma.aIConversation.update({ where: { id: conversation.id }, data: { updatedAt: new Date() } });

  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.CREATE,
    entity: "AIConversation",
    entityId: conversation.id
  });

  revalidatePath("/advisor");
  revalidatePath("/dashboard");
}

export async function updateRecommendationStatus(formData: FormData) {
  const tenant = await getTenant();
  assertPermission(tenant.role, "advisor:write");
  const id = formString(formData, "id");
  const status = formString(formData, "status");
  if (!["OPEN", "ACCEPTED", "DISMISSED", "COMPLETED"].includes(status)) throw new Error("Invalid recommendation status.");
  const recommendation = await prisma.aIRecommendation.update({
    where: { id, organizationId: tenant.organizationId },
    data: { status: status as "OPEN" | "ACCEPTED" | "DISMISSED" | "COMPLETED" }
  });
  await audit({
    organizationId: tenant.organizationId,
    actorId: tenant.userId,
    action: AuditAction.UPDATE,
    entity: "AIRecommendation",
    entityId: recommendation.id,
    metadata: { status }
  });
  revalidatePath("/advisor");
  revalidatePath("/dashboard");
}
