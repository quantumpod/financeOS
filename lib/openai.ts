import OpenAI from "openai";

let client: OpenAI | null = null;

export function getOpenAI() {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is required for AI advisor and document extraction.");
  }

  client ??= new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });

  return client;
}

export const openAIAdvisorModel = process.env.OPENAI_ADVISOR_MODEL ?? process.env.OPENAI_MODEL ?? "gpt-5.4-mini";
export const openAIDocumentModel = process.env.OPENAI_DOCUMENT_MODEL ?? process.env.OPENAI_MODEL ?? "gpt-5.4-nano";
