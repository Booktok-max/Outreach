import { describe, expect, it } from "vitest";
import { renderEmail } from "@/lib/gmail/templates";

describe("Gmail draft templates", () => {
  it("renders the author note with the exact verified detail and current positioning", () => {
    const result = renderEmail({ key: "author-note", firstName: "Alex", bookTitle: "A Novel", detail: "its careful portrayal of a small coastal community" });
    expect(result.subject).toBe("A note about A Novel | Atomic Shelf");
    expect(result.text).toContain("small coastal community");
    expect(result.text).toContain("unconditionally free");
    expect(result.text).toContain("book discovery and reader promotion platform");
    expect(result.text).not.toContain("Amazon Ads Agency");
  });

  it("requires a real observation for first-contact and spotlight templates", () => {
    expect(() => renderEmail({ key: "book-spotlight", firstName: "Alex", bookTitle: "A Novel", detail: "short" })).toThrow(/genuine, verified/);
  });

  it("renders a gentle follow-up without inventing a book detail", () => {
    const result = renderEmail({ key: "follow-up", firstName: "Alex", bookTitle: "A Novel" });
    expect(result.text).toContain("briefly follow up on my note about A Novel");
    expect(result.text).toContain("no worries at all");
  });

  it("escapes HTML supplied in the observation", () => {
    const result = renderEmail({ key: "author-note", firstName: "Alex", bookTitle: "A Novel", detail: "<script>alert('x')</script> is a verified detail" });
    expect(result.html).not.toContain("<script>");
    expect(result.html).toContain("&lt;script&gt;");
  });
});
