export const EMAIL_TEMPLATES = [
  { key: "author-note", label: "Editorial Author Outreach", subject: "A note about {bookTitle} | Atomic Shelf", requiresDetail: true },
  { key: "book-spotlight", label: "Book Spotlight", subject: "A book spotlight for {bookTitle} | Atomic Shelf", requiresDetail: true },
  { key: "follow-up", label: "Gentle Follow-up", subject: "Following up about {bookTitle} | Atomic Shelf", requiresDetail: false },
] as const;

export type EmailTemplateKey = (typeof EMAIL_TEMPLATES)[number]["key"];

export interface EmailTemplateInput {
  key: EmailTemplateKey;
  firstName: string;
  bookTitle: string;
  detail?: string;
}

export interface RenderedEmail {
  subject: string;
  text: string;
  html: string;
}

const SIGNATURE =
  "Warm regards,\nNick Talam\nCo-founder | Atomic Shelf\nBook Discovery & Reader Promotion\nnick@atomic-shelf.com | 0729550524\nhttps://atomic-shelf.com\nAtomic Shelf · 12 Sonoiya Plaza, Eldoret";

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function paragraphs(text: string): string {
  return text.split("\n\n").map((part) => "<p>" + escapeHtml(part).replace(/\n/g, "<br>") + "</p>").join("");
}

export function renderEmail(input: EmailTemplateInput): RenderedEmail {
  const firstName = input.firstName.trim() || "there";
  const title = input.bookTitle.trim();
  const detail = (input.detail ?? "").trim();
  if (!title) throw new Error("Choose a book before creating a draft.");
  const selected = EMAIL_TEMPLATES.find((item) => item.key === input.key);
  if (!selected) throw new Error("Choose a valid email template.");
  if (selected.requiresDetail && detail.length < 20) {
    throw new Error("Add a genuine, verified book-specific observation (at least 20 characters).");
  }

  let paragraphsText: string[];
  if (input.key === "author-note") {
    paragraphsText = [
      "THE SHELF\nStories deserve to be discovered.\nATOMIC SHELF · BOOK DISCOVERY",
      "Hello " + firstName + ",",
      "I came across " + title + " and was interested in its " + detail,
      "I’m reaching out from Atomic Shelf, a book discovery and reader promotion platform. We help independent authors make their books easier for readers to discover through The Shelf catalogue and our reader-facing features.",
      "A free place on The Shelf\nWe can list your book in The Shelf unconditionally free. There is no purchase, subscription, video or social-posting requirement.",
      "If you’d like to be included, simply reply and I’ll share the straightforward next step. Any additional promotional support is entirely optional and can be discussed separately.",
      SIGNATURE,
    ];
  } else if (input.key === "book-spotlight") {
    paragraphsText = [
      "THE SHELF\nA story worth putting in front of readers.\nBOOK SPOTLIGHT · ATOMIC SHELF",
      "Hello " + firstName + ",",
      "I’m getting in touch about " + title + ", particularly its " + detail,
      "Atomic Shelf is a book discovery and reader promotion platform. We help readers discover books through our catalogue, curated features and book promotions, and help independent authors reach interested readers. We’d be glad to consider " + title + " for a place on The Shelf.",
      "Start with a free listing\nThe catalogue listing is unconditionally free. No purchase, subscription, video or social-posting requirement.",
      "Would you be interested in having the book included? Reply here and I’ll share the details. Optional promotional opportunities can be discussed separately if relevant.",
      SIGNATURE,
    ];
  } else {
    paragraphsText = [
      "THE SHELF\nJust bringing this back to the top of your inbox.\nA QUICK FOLLOW-UP · ATOMIC SHELF",
      "Hello " + firstName + ",",
      "I wanted to briefly follow up on my note about " + title + ".",
      "The free Atomic Shelf catalogue listing is still available if you’d like another place for readers to discover the book. Atomic Shelf is a book discovery and reader promotion platform, and the catalogue listing is unconditionally free, with no purchase, subscription, video or social-posting requirement.",
      "If it sounds useful, just reply and I’ll send the next step. And if it isn’t a fit, no worries at all.",
      SIGNATURE,
    ];
  }

  const bodyText = paragraphsText.join("\n\n");
  const text = bodyText + "\n\nYou’re receiving this note because your book or author work appeared in our outreach research. If you’d prefer not to receive further emails, unsubscribe here: https://atomic-shelf.com/unsubscribe";
  const html = '<div style="max-width:620px;margin:0 auto;padding:28px 20px;font-family:Arial,Helvetica,sans-serif;color:#292724;font-size:15px;line-height:1.75"><div style="font-family:Georgia,serif;font-size:24px;color:#7b3d54;margin-bottom:20px">THE SHELF</div>' +
    paragraphs(bodyText) +
    '<p style="margin-top:24px;padding-top:14px;border-top:1px solid #eee5df;font-size:12px;color:#827a76">You’re receiving this note because your book or author work appeared in our outreach research. If you’d prefer not to receive further emails, <a href="https://atomic-shelf.com/unsubscribe">unsubscribe here</a>.</p></div>';
  return {
    subject: selected.subject.replace("{bookTitle}", title),
    text,
    html,
  };
}
