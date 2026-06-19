import { NextResponse } from "next/server";
import { getRuntimeEnvironmentStatus } from "@/lib/environment";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const environment = getRuntimeEnvironmentStatus();
  let database = false;
  let schema = false;

  try {
    await prisma.$queryRaw`SELECT 1`;
    database = true;

    await prisma.user.findFirst({ select: { id: true } });
    schema = true;
  } catch (error) {
    console.error(JSON.stringify({ event: "readiness_database_failure", message: error instanceof Error ? error.message : "Unknown database error" }));
  }

  const ready = database && schema && environment.core;
  return NextResponse.json(
    {
      status: ready ? "ready" : "not_ready",
      checks: { database, schema, environment: environment.core },
      providers: environment.providers,
      timestamp: new Date().toISOString()
    },
    {
      status: ready ? 200 : 503,
      headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" }
    }
  );
}
