import { NextResponse } from "next/server";
import { z } from "zod";
import { actorName, requireSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createGmailDraft } from "@/lib/gmail/gmail-api";
import { renderEmail, EMAIL_TEMPLATES } from "@/lib/gmail/templates";

const DraftRequest = z.object({
  personId: z.string().min(1).max(60),
  bookId: z.string().min(1).max(60),
  templateKey: z.enum(["author-note", "book-spotlight", "follow-up"]),
  detail: z.string().max(1200).optional().default(""),
});

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const session = await requireSession();
  try {
    const input = DraftRequest.parse(await request.json());
    const person = await prisma.person.findUnique({
      where: { id: input.personId },
      include: {
        outreach: true,
        books: { where: { bookId: input.bookId }, include: { book: true }, take: 1 },
      },
    });
    if (!person) return NextResponse.json({ error: "Author record not found." }, { status: 404 });
    if (person.outreach?.status !== "APPROVED") {
      return NextResponse.json({ error: "This author must be approved before a Gmail draft can be created." }, { status: 403 });
    }
    if (person.outreach.suppressionReason || person.outreach.status === "SUPPRESSED") {
      return NextResponse.json({ error: "This contact is suppressed and cannot be drafted." }, { status: 403 });
    }
    if (person.emailStatus !== "VALID" || !person.primaryEmail || !EMAIL_PATTERN.test(person.primaryEmail)) {
      return NextResponse.json({ error: "A valid, verified email address is required." }, { status: 422 });
    }
    const link = person.books[0];
    if (!link) return NextResponse.json({ error: "Choose a book linked to this author." }, { status: 422 });

    const firstName = person.firstName?.trim() || person.penName?.trim().split(/\s+/)[0] || "";
    const template = EMAIL_TEMPLATES.find((item) => item.key === input.templateKey);
    if (!template) return NextResponse.json({ error: "Choose a valid template." }, { status: 422 });
    const rendered = renderEmail({
      key: input.templateKey,
      firstName,
      bookTitle: link.book.title,
      detail: input.detail,
    });
    const draft = await createGmailDraft({
      to: person.primaryEmail,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
    });
    await prisma.gmailDraftLog.create({
      data: {
        personId: person.id,
        bookId: link.book.id,
        templateKey: input.templateKey,
        gmailDraftId: draft.id,
        recipient: person.primaryEmail,
        subject: rendered.subject,
        createdBy: actorName(session) ?? "operator",
      },
    });
    return NextResponse.json({
      ok: true,
      draftId: draft.id,
      subject: rendered.subject,
      recipient: person.primaryEmail,
      gmailUrl: "https://mail.google.com/mail/u/0/#drafts",
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Check the selected author, book and template." }, { status: 400 });
    }
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not create Gmail draft." }, { status: 400 });
  }
}
