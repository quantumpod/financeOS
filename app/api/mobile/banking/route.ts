import { NextResponse } from "next/server";
import { getBankingData, getPlaidConnections } from "@/actions/banking";
import { apiErrorResponse } from "@/lib/api-error";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [accounts, plaidConnections] = await Promise.all([getBankingData(), getPlaidConnections()]);
    return NextResponse.json({ accounts, plaidConnections }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error, "Unable to load banking data.");
  }
}
