import { NextResponse } from "next/server";
import { syncPlaidConnection } from "@/lib/plaid-sync";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const connections = await prisma.plaidConnection.findMany({
    where: { active: true },
    select: { id: true, organizationId: true }
  });
  const results = [];
  for (const connection of connections) {
    try {
      const sync = await syncPlaidConnection(connection.id, connection.organizationId);
      results.push({ connectionId: connection.id, ok: true, ...sync });
    } catch (error) {
      results.push({ connectionId: connection.id, ok: false, error: error instanceof Error ? error.message : "Sync failed." });
    }
  }
  return NextResponse.json({ processed: connections.length, results });
}
