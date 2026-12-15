"use client";

import * as React from "react";
import { EMAIL_TEMPLATES } from "@/lib/gmail/templates";

type BookOption = { id: string; title: string };
type GmailStatus = { connected: boolean; email: string | null };

export function GmailDraftComposer({
  personId,
  books,
  eligible,
  ineligibleReason,
}: {
  personId: string;
  books: BookOption[];
  eligible: boolean;
  ineligibleReason: string;
}) {
  const [status, setStatus] = React.useState<GmailStatus | null>(null);
  const [bookId, setBookId] = React.useState(books[0]?.id ?? "");
  const [templateKey, setTemplateKey] = React.useState<string>("author-note");
  const [detail, setDetail] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    fetch("/api/gmail/status", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not check Gmail connection.");
        return response.json() as Promise<GmailStatus>;
      })
      .then((value) => { if (active) setStatus(value); })
      .catch(() => { if (active) setStatus({ connected: false, email: null }); });
    return () => { active = false; };
  }, []);

  const selectedTemplate = EMAIL_TEMPLATES.find((item) => item.key === templateKey);
  const needsDetail = selectedTemplate?.requiresDetail ?? false;

  async function createDraft() {
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch("/api/gmail/drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ personId, bookId, templateKey, detail }),
      });
      const result = await response.json() as { error?: string; subject?: string; recipient?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not create the draft.");
      setSuccess("Draft created in Gmail for " + (result.recipient ?? "the selected author") + ": " + (result.subject ?? ""));
      setDetail("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create the draft.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-lg border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">Create Gmail draft</h3>
          <p className="mt-1 text-xs text-muted-foreground">One author and one book at a time. Creates a draft only; it never sends.</p>
        </div>
        {status?.connected ? (
          <span className="rounded-full border px-2 py-1 text-[11px] text-muted-foreground">Connected: {status.email}</span>
        ) : null}
      </div>

      {status === null ? <p className="mt-3 text-xs text-muted-foreground">Checking Gmail connection…</p> : null}
      {status && !status.connected ? (
        <div className="mt-3 rounded-md bg-muted/50 p-3">
          <p className="text-xs text-muted-foreground">Connect the Gmail mailbox that should hold the drafts.</p>
          <a href="/api/gmail/connect" className="mt-2 inline-flex rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground">Connect Gmail</a>
        </div>
      ) : null}

      {status?.connected ? (
        <div className="mt-4 flex flex-col gap-3">
          {!eligible ? <p className="rounded-md border border-amber-300 p-3 text-xs text-amber-800">{ineligibleReason}</p> : null}
          {books.length === 0 ? <p className="text-xs text-muted-foreground">Link a book to this author before creating a draft.</p> : null}
          <label className="flex flex-col gap-1 text-xs">
            <span className="font-medium">Book</span>
            <select className="rounded-md border bg-background px-3 py-2" value={bookId} onChange={(event) => setBookId(event.target.value)}>
              {books.map((book) => <option key={book.id} value={book.id}>{book.title}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs">
            <span className="font-medium">Email template</span>
            <select className="rounded-md border bg-background px-3 py-2" value={templateKey} onChange={(event) => setTemplateKey(event.target.value)}>
              {EMAIL_TEMPLATES.map((template) => <option key={template.key} value={template.key}>{template.label}</option>)}
            </select>
          </label>
          {needsDetail ? (
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium">Verified book-specific observation <span className="text-destructive">(required)</span></span>
              <textarea className="min-h-24 rounded-md border bg-background px-3 py-2" value={detail} onChange={(event) => setDetail(event.target.value)} placeholder="Add a genuine, verified book detail as a short phrase (for example, “careful portrayal of a small coastal community”). This will be inserted as written." />
              <span className="text-muted-foreground">The app will not invent a plot detail or fill this in from assumptions.</span>
            </label>
          ) : null}
          {error ? <p role="alert" className="text-xs text-destructive">{error}</p> : null}
          {success ? <div className="rounded-md border border-emerald-300 p-3 text-xs"><p>{success}</p><a className="mt-2 inline-block font-medium text-primary underline" href="https://mail.google.com/mail/u/0/#drafts" target="_blank" rel="noreferrer">Open Gmail drafts</a></div> : null}
          <div>
            <button type="button" onClick={createDraft} disabled={busy || !eligible || books.length === 0 || !bookId || (needsDetail && detail.trim().length < 20)} className="rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">
              {busy ? "Creating draft…" : "Create Gmail draft"}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
