CREATE TABLE "gmail_connection" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "encryptedRefreshToken" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "gmail_connection_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "gmail_draft_log" (
  "id" TEXT NOT NULL,
  "personId" TEXT NOT NULL,
  "bookId" TEXT NOT NULL,
  "templateKey" TEXT NOT NULL,
  "gmailDraftId" TEXT NOT NULL,
  "recipient" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "createdBy" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "gmail_draft_log_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "gmail_draft_log_personId_createdAt_idx" ON "gmail_draft_log"("personId", "createdAt");
CREATE INDEX "gmail_draft_log_gmailDraftId_idx" ON "gmail_draft_log"("gmailDraftId");

ALTER TABLE "gmail_draft_log" ADD CONSTRAINT "gmail_draft_log_personId_fkey"
  FOREIGN KEY ("personId") REFERENCES "person"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "gmail_draft_log" ADD CONSTRAINT "gmail_draft_log_bookId_fkey"
  FOREIGN KEY ("bookId") REFERENCES "book"("id") ON DELETE CASCADE ON UPDATE CASCADE;
