import { randomUUID } from "node:crypto";
import { getGmailAccessToken } from "./oauth";

function safeHeader(value: string): string {
  return value.replace(/[\r\n]/g, " ").trim();
}

function encodeHeader(value: string): string {
  const clean = safeHeader(value);
  return /[^\x20-\x7E]/.test(clean)
    ? "=?UTF-8?B?" + Buffer.from(clean, "utf8").toString("base64") + "?="
    : clean;
}

export async function createGmailDraft(input: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<{ id: string; messageId?: string }> {
  const accessToken = await getGmailAccessToken();
  const boundary = "atomic_shelf_" + randomUUID().replace(/-/g, "");
  const plain = Buffer.from(input.text, "utf8").toString("base64");
  const html = Buffer.from(input.html, "utf8").toString("base64");
  const mime = [
    "To: " + safeHeader(input.to),
    "Subject: " + encodeHeader(input.subject),
    "MIME-Version: 1.0",
    'Content-Type: multipart/alternative; boundary="' + boundary + '"',
    "",
    "--" + boundary,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    plain,
    "--" + boundary,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    html,
    "--" + boundary + "--",
    "",
  ].join("\r\n");
  const raw = Buffer.from(mime, "utf8").toString("base64url");
  const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/drafts", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + accessToken,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ message: { raw } }),
    cache: "no-store",
  });
  const data = await response.json() as { id?: string; message?: { id?: string }; error?: { message?: string } };
  if (!response.ok || !data.id) {
    throw new Error("Gmail could not create the draft. " + (data.error?.message ?? "Try reconnecting Gmail."));
  }
  return { id: data.id, messageId: data.message?.id };
}
