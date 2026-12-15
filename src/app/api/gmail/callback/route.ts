import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { finishGmailOAuth } from "@/lib/gmail/oauth";

export async function GET(request: Request) {
  await requireSession();
  const url = new URL(request.url);
  const providerError = url.searchParams.get("error");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (providerError || !code || !state) {
    return NextResponse.redirect(new URL("/settings?gmail=error", url.origin));
  }
  try {
    await finishGmailOAuth(code, state);
    return NextResponse.redirect(new URL("/settings?gmail=connected", url.origin));
  } catch {
    return NextResponse.redirect(new URL("/settings?gmail=error", url.origin));
  }
}
