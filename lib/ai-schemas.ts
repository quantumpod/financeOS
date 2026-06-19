import { z } from "zod";

const extractedItem = z.object({
  date: z.string().nullable(),
  description: z.string(),
  amount: z.number(),
  category: z.string(),
  confidence: z.number().min(0).max(1)
});

export const documentExtractionResultSchema = z.object({
  documentType: z.string(),
  summary: z.string(),
  confidence: z.number().min(0).max(1),
  transactions: z.array(extractedItem.extend({ type: z.enum(["INCOME", "EXPENSE", "TRANSFER", "PAYMENT", "OTHER"]) })),
  income: z.array(extractedItem),
  expenses: z.array(extractedItem),
  debts: z.array(z.object({
    lender: z.string(),
    balance: z.number(),
    interestRate: z.number().nullable(),
    minimumPayment: z.number().nullable(),
    dueDate: z.string().nullable(),
    confidence: z.number().min(0).max(1)
  }))
});

export const documentExtractionJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["documentType", "summary", "confidence", "transactions", "income", "expenses", "debts"],
  properties: {
    documentType: { type: "string" },
    summary: { type: "string" },
    confidence: { type: "number", minimum: 0, maximum: 1 },
    transactions: {
      type: "array",
      items: {
        type: "object", additionalProperties: false,
        required: ["date", "description", "amount", "category", "confidence", "type"],
        properties: {
          date: { type: ["string", "null"] }, description: { type: "string" }, amount: { type: "number" },
          category: { type: "string" }, confidence: { type: "number", minimum: 0, maximum: 1 },
          type: { type: "string", enum: ["INCOME", "EXPENSE", "TRANSFER", "PAYMENT", "OTHER"] }
        }
      }
    },
    income: { type: "array", items: { $ref: "#/$defs/item" } },
    expenses: { type: "array", items: { $ref: "#/$defs/item" } },
    debts: {
      type: "array",
      items: {
        type: "object", additionalProperties: false,
        required: ["lender", "balance", "interestRate", "minimumPayment", "dueDate", "confidence"],
        properties: {
          lender: { type: "string" }, balance: { type: "number" }, interestRate: { type: ["number", "null"] },
          minimumPayment: { type: ["number", "null"] }, dueDate: { type: ["string", "null"] },
          confidence: { type: "number", minimum: 0, maximum: 1 }
        }
      }
    }
  },
  $defs: {
    item: {
      type: "object", additionalProperties: false,
      required: ["date", "description", "amount", "category", "confidence"],
      properties: {
        date: { type: ["string", "null"] }, description: { type: "string" }, amount: { type: "number" },
        category: { type: "string" }, confidence: { type: "number", minimum: 0, maximum: 1 }
      }
    }
  }
} as const;

export const advisorResultSchema = z.object({
  title: z.string(),
  answer: z.string(),
  impactCents: z.number().int().nullable(),
  actions: z.array(z.object({ label: z.string(), priority: z.enum(["HIGH", "MEDIUM", "LOW"]) }))
});

export const advisorResultJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "answer", "impactCents", "actions"],
  properties: {
    title: { type: "string" },
    answer: { type: "string" },
    impactCents: { type: ["integer", "null"] },
    actions: {
      type: "array",
      items: {
        type: "object", additionalProperties: false, required: ["label", "priority"],
        properties: { label: { type: "string" }, priority: { type: "string", enum: ["HIGH", "MEDIUM", "LOW"] } }
      }
    }
  }
} as const;
