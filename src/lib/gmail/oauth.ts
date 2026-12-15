import { randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { encryptRefreshToken, decryptRefreshToken } from "./crypto";

const STATE_COOKIE = "gmail_oauth_state";
const CONNECTION_ID = "primary";

function oauthConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error("Google OAuth is not configured. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_REDIRECT_URI.");
  }
  return { clientId, clientSecret, redirectUri };
}

export async function beginGmailOAuth(): Promise<string> {
  const config = oauthConfig();
  const state = randomBytes(32).toString("hex");
  const store = await cookies();
  store.set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email https://www.googleapis.com/auth/gmail.compose");
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("include_granted_scopes", "true");
  url.searchParams.set("state", state);
  return url.toString();
}

export async function finishGmailOAuth(code: string, state: string): Promise<string> {
  const store = await cookies();
  const expected = store.get(STATE_COOKIE)?.value ?? "";
  store.delete(STATE_COOKIE);
  const receivedBuffer = Buffer.from(state);
  const expectedBuffer = Buffer.from(expected);
  if (!expected || receivedBuffer.length !== expectedBuffer.length || !timingSafeEqual(receivedBuffer, expectedBuffer)) {
    throw new Error("Google OAuth state check failed. Please reconnect Gmail.");
  }

  const config = oauthConfig();
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
      grant_type: "authorization_code",
    }),
    cache: "no-store",
  });
  const tokenData = await tokenResponse.json() as {
    access_token?: string;
    refresh_token?: string;
    error?: string;
  };
  if (!tokenResponse.ok || !tokenData.access_token) {
    throw new Error("Google did not complete Gmail authorisation. " + (tokenData.error ?? "Try again."));
  }

  const current = await prisma.gmailConnection.findUnique({ where: { id: CONNECTION_ID } });
  const refreshToken = tokenData.refresh_token ?? (current ? decryptRefreshToken(current.encryptedRefreshToken) : null);
  if (!refreshToken) throw new Error("Google did not return a refresh token. Revoke the app's Google access and reconnect with consent.");

  const profileResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: { Authorization: "Bearer " + tokenData.access_token },
    cache: "no-store",
  });
  const profile = await profileResponse.json() as { email?: string; verified_email?: boolean };
  if (!profileResponse.ok || !profile.email || profile.verified_email === false) {
    throw new Error("Could not verify the connected Google account.");
  }

  await prisma.gmailConnection.upsert({
    where: { id: CONNECTION_ID },
    create: { id: CONNECTION_ID, email: profile.email, encryptedRefreshToken: encryptRefreshToken(refreshToken) },
    update: { email: profile.email, encryptedRefreshToken: encryptRefreshToken(refreshToken) },
  });
  return profile.email;
}

export async function gmailConnectionStatus(): Promise<{ connected: boolean; email: string | null }> {
  const connection = await prisma.gmailConnection.findUnique({ where: { id: CONNECTION_ID } });
  return { connected: Boolean(connection), email: connection?.email ?? null };
}

export async function getGmailAccessToken(): Promise<string> {
  const connection = await prisma.gmailConnection.findUnique({ where: { id: CONNECTION_ID } });
  if (!connection) throw new Error("Connect Gmail before creating a draft.");
  const config = oauthConfig();
  const refreshToken = decryptRefreshToken(connection.encryptedRefreshToken);
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
    cache: "no-store",
  });
  const data = await response.json() as { access_token?: string; error?: string };
  if (!response.ok || !data.access_token) {
    throw new Error("Gmail authorisation expired. Reconnect Gmail. " + (data.error ?? ""));
  }
  return data.access_token;
}
