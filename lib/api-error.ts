import crypto from "node:crypto";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function apiErrorResponse(error: unknown, fallback: string) {
  if (error instanceof ZodError) {
    return NextResponse.json({ error: "Invalid request data." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  if (error instanceof Error && error.message.startsWith("Missing permission:")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2025") return NextResponse.json({ error: "Resource not found." }, { status: 404, headers: { "Cache-Control": "no-store" } });
    if (error.code === "P2002") return NextResponse.json({ error: "This resource already exists." }, { status: 409, headers: { "Cache-Control": "no-store" } });
  }

  const requestId = crypto.randomUUID();
  console.error(JSON.stringify({
    event: "api_error",
    requestId,
    timestamp: new Date().toISOString(),
    error: error instanceof Error ? { name: error.name, message: error.message, stack: error.stack } : { message: String(error) }
  }));
  return NextResponse.json({ error: fallback, requestId }, { status: 500, headers: { "Cache-Control": "no-store" } });
}
