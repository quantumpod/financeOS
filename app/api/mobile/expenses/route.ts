import { NextResponse } from "next/server";
import { createExpense, getExpenseData } from "@/actions/expenses";
import { apiErrorResponse } from "@/lib/api-error";
import { expenseForm } from "@/lib/mobile-api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getExpenseData(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error, "Unable to load expenses.");
  }
}

export async function POST(request: Request) {
  try {
    await createExpense(expenseForm(await request.json() as Record<string, unknown>));
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error, "Unable to create expense.");
  }
}
