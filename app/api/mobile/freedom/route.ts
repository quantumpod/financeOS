import { NextResponse } from "next/server";
import { getFreedomData } from "@/actions/freedom";
import { apiErrorResponse } from "@/lib/api-error";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getFreedomData(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error, "Unable to load the Freedom projection.");
  }
}
