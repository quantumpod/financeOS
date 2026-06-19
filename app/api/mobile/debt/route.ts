import { NextResponse } from "next/server";
import { getDebtData } from "@/actions/debt";
import { apiErrorResponse } from "@/lib/api-error";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getDebtData(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error, "Unable to load debt data.");
  }
}
