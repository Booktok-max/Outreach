import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { beginGmailOAuth } from "@/lib/gmail/oauth";

export async function GET() {
  try {
    await requireSession();
    return NextResponse.redirect(await beginGmailOAuth());
  } catch (error) {
    if (error instanceof Error && error.message.includes("Google OAuth is not configured")) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    throw error;
  }
}
