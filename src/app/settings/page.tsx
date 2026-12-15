import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CANONICAL_FIELD_DEFINITIONS } from "@/lib/import/fields";
import { gmailConnectionStatus } from "@/lib/gmail/oauth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Settings" };

const LIMITS = [
  ["Maximum upload size", "10 MB (MAX_UPLOAD_BYTES)"],
  ["Maximum rows per import", "20,000 (MAX_IMPORT_ROWS)"],
  ["Target dataset size for V1", "~5,000 rows"],
  ["Staged row retention", "Raw source values are kept on import_row for audit"],
  ["Session lifetime", "12 hours (signed cookie)"],
];

const ROADMAP = [
  "AI book research and enrichment",
  "Amazon / Goodreads / BookTok lookups",
  "GMass API sending, follow-ups, tracking",
  "Suppression sync with external providers",
];

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ gmail?: string }>;
}) {
  const [gmail, params] = await Promise.all([gmailConnectionStatus(), searchParams]);
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4">
      <PageHeader title="Settings" description="Operational limits, canonical fields and connected services." />
      {params.gmail === "connected" ? <p className="rounded-md border border-emerald-300 p-3 text-xs">Gmail connected successfully.</p> : null}
      {params.gmail === "error" ? <p className="rounded-md border border-destructive p-3 text-xs">Gmail connection was not completed. Check OAuth configuration and try again.</p> : null}
      <Card>
        <CardHeader>
          <CardTitle>Gmail draft connection</CardTitle>
          <CardDescription>
            Connect the mailbox that should hold reviewed author drafts. Google&apos;s gmail.compose OAuth scope also permits sending through the API, but Outreach only creates drafts and has no send action. Any later sending decision remains manual in Gmail.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs">
            {gmail.connected ? <><p className="font-medium">Connected: {gmail.email}</p><p className="mt-1 text-muted-foreground">Refresh credentials are encrypted at rest.</p></> : <p className="text-muted-foreground">No Gmail mailbox connected.</p>}
          </div>
          <a href="/api/gmail/connect" className="rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground">{gmail.connected ? "Reconnect Gmail" : "Connect Gmail"}</a>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Limits &amp; configuration</CardTitle><CardDescription>Values are read from environment variables on the server - never from the browser.</CardDescription></CardHeader>
        <CardContent className="flex flex-col gap-2 text-xs">
          {LIMITS.map(([label, value]) => <div key={label} className="flex items-start justify-between gap-3 border-b pb-2 last:border-0"><span className="text-muted-foreground">{label}</span><span className="text-right font-medium">{value}</span></div>)}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Canonical fields</CardTitle><CardDescription>The mapping engine recognises these fields, each with its own alias list.</CardDescription></CardHeader>
        <CardContent><div className="flex flex-wrap gap-1.5">{CANONICAL_FIELD_DEFINITIONS.map((definition) => <span key={definition.field} className="rounded-sm border px-2 py-0.5 text-[11px]" title={definition.description + " Aliases: " + definition.aliases.slice(0, 6).join(", ") + "…"}>{definition.label}</span>)}</div></CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Out of scope for V1</CardTitle><CardDescription>These remain deliberately unimplemented.</CardDescription></CardHeader>
        <CardContent><ul className="list-disc pl-4 text-xs text-muted-foreground">{ROADMAP.map((item) => <li key={item}>{item}</li>)}</ul></CardContent>
      </Card>
    </div>
  );
}
