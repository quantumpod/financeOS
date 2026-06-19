import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ACTION_FLASH_COOKIE, type ActionFlash } from "@/lib/action-flash";

export async function GET() {
  const cookieStore = await cookies();
  const encoded = cookieStore.get(ACTION_FLASH_COOKIE)?.value;
  cookieStore.delete(ACTION_FLASH_COOKIE);

  let flash: ActionFlash | null = null;
  if (encoded) {
    try {
      flash = JSON.parse(decodeURIComponent(encoded)) as ActionFlash;
    } catch {
      flash = null;
    }
  }

  return NextResponse.json({ flash }, { headers: { "Cache-Control": "no-store" } });
}
