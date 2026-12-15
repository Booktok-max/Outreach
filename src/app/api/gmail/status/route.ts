import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { gmailConnectionStatus } from "@/lib/gmail/oauth";

export async function GET() {
  await requireSession();
  return NextResponse.json(await gmailConnectionStatus(), {
    headers: { "Cache-Control": "no-store" },
  });
}
