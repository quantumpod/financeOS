import { NextResponse } from "next/server";
import { deleteExpense, updateExpense } from "@/actions/expenses";
import { apiErrorResponse } from "@/lib/api-error";
import { expenseForm } from "@/lib/mobile-api";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const formData = expenseForm(await request.json() as Record<string, unknown>);
    formData.set("id", id);
    await updateExpense(formData);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiErrorResponse(error, "Unable to update expense.");
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const formData = new FormData();
    formData.set("id", id);
    await deleteExpense(formData);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiErrorResponse(error, "Unable to delete expense.");
  }
}
