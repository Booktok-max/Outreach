# Gmail draft workflow

The lead detail page creates one Gmail draft for one approved author and one linked book. The application never sends messages.

## Google Cloud setup

1. Enable the Gmail API in Google Cloud Console.
2. Configure the OAuth consent screen for the operator account.
3. Create an OAuth client ID with application type **Web application**.
4. Add this exact authorised redirect URI: `https://YOUR_OUTREACH_HOST/api/gmail/callback`.
5. Add these server-only environment variables to the deployment:
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `GOOGLE_REDIRECT_URI` (must exactly match the authorised redirect URI)
   - `GOOGLE_TOKEN_ENCRYPTION_KEY` (base64-encoded 32-byte random key)
6. Apply the Prisma migration, regenerate Prisma Client, and redeploy.
7. Sign in to Outreach, open Settings, and select **Connect Gmail**.

The Gmail API's `gmail.compose` OAuth scope is required by Google's draft-creation endpoint. Google defines that scope as permitting draft management **and sending**. The application deliberately implements only the `users.drafts.create` API call: there is no send endpoint, send button, scheduled sending, or bulk-draft operation. The operator reviews any created draft in Gmail and makes any later sending decision there. Do not describe the OAuth grant itself as draft-only.

Refresh tokens are encrypted with AES-256-GCM before they are stored in Postgres. The OAuth state value is checked against a short-lived, HTTP-only cookie.

## Operator workflow

1. Open one lead record.
2. Review the author, book, email address and outreach approval.
3. Choose the linked book and one of the three saved template styles: Editorial Author Outreach, Book Spotlight or Gentle Follow-up.
4. For the first two templates, enter a genuine, verified book-specific observation. The application inserts it as provided; it does not invent plot details.
5. Create the Gmail draft and inspect it in Gmail before making any manual sending decision.

Draft creation is blocked unless the lead is approved, has a valid email address, has no suppression reason, and the selected book is linked to that lead. Each created Gmail draft is recorded in `gmail_draft_log`.

## Scope and safety

- One author and one linked book per request.
- No bulk draft generation.
- No send endpoint, send action, or scheduled sending in Outreach.
- No drafts for pending, rejected, suppressed or invalid-email contacts.
- The templates use current Atomic Shelf positioning, describe The Shelf listing as unconditionally free, keep promotion optional, and use the Eldoret address without adding a country.
- The operator must verify the personalised book observation and the final draft.
