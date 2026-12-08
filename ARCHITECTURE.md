# Architecture notes

## The short version

It's one Next.js app. The pages and the API live together, the server talks to a libSQL database, and the editor is TipTap. I kept it to one deployable unit on purpose so there's nothing extra for a reviewer to run.

What I used and why:

- **Next.js 16 with the App Router.** Pages and API routes in one project, one deploy.
- **TipTap v3.** It's built on ProseMirror and gives me a solid editor with headings, lists, quotes, alignment and underline without me fighting contenteditable.
- **libSQL.** It's SQLite as a local file and Turso in production, with the same driver and the same SQL. I didn't want local and production to behave differently.
- **zod** to validate every request body, **sanitize-html** to control what HTML can be stored, and **mammoth**, **marked** and **turndown** for importing and exporting.
- **Tailwind** and **lucide** icons for the UI, **vitest** for tests.

## How a request flows

```
Browser
  │  page request ──► proxy.ts (no session cookie? redirect to /login)
  │                       │
  │                       ▼
  │              page / API route
  │                       │  requireUser(): check the signed cookie, load the user
  │                       ▼
  │              lib/documents.ts ──► one query loads the doc, its owner and
  │                       │            the caller's share row, then works out
  │                       │            their role (owner / editor / viewer)
  │                       ▼
  │              libSQL (file locally, Turso in production)
  │
  └─ editor ── useDocumentSaver ── PATCH /api/documents/:id ──► same path
```

Every API route goes through a small `route()` wrapper in `lib/http.ts`. It turns my typed errors into the right status code and a JSON message, and anything unexpected becomes a plain 500 that's logged on the server, so stack traces never reach the browser.

## Data

Three tables:

- `users`: id, email, name, avatar color, password hash
- `documents`: id, title, content (sanitized HTML), owner, created and updated timestamps
- `document_shares`: which user has which role (viewer or editor) on which document

The owner is a column on the document, not a row in the shares table, so there's exactly one place that says who owns something. The schema and the demo users are created on startup if they don't already exist, so a fresh database just works.

## Who can do what

| Action | Owner | Editor | Viewer |
| --- | --- | --- | --- |
| Open the document | yes | yes | yes |
| Edit the title and content | yes | yes | no |
| Share, change roles, remove people | yes | no | no |
| Delete the document | yes | no | no |

Two rules I cared about:

- If you have no access at all, you get a **404**, not a 403. The API shouldn't confirm that a document exists to someone who wasn't given it.
- If you can see the doc but your role doesn't allow the action, you get a **403**.

The checks live in the data layer (`lib/documents.ts`), not in the UI. Hiding the toolbar for viewers is just a nicer experience. A viewer who calls the API directly still gets turned away. The rules themselves are small pure functions in `lib/permissions.ts`, which made them easy to test on their own.

## Why I store HTML

Documents are saved as HTML, limited to a small allowlist: paragraphs, H1 to H3, bold, italic, underline, strike, lists, quotes, code, links and text alignment.

I went back and forth on this versus ProseMirror's JSON format and landed on HTML because:

- TipTap reads and writes HTML natively, so the client doesn't need a conversion step.
- Importing gets much simpler. A `.txt`, `.md` or `.docx` file just becomes HTML on the server, I sanitize it and save it. I don't have to rebuild the editor's schema on the server.
- Every write goes through the sanitizer, so nothing outside the allowlist can reach the database. That matters once documents are shared, because one person's content is rendered in someone else's browser.

The downside is that HTML is less structured than JSON. If I add real-time co-editing later, I'd move to a CRDT anyway, so this felt like the right call for now.

## Autosave and conflicts

Saving is handled by `hooks/use-document-saver.ts`:

- Edits are batched and saved about 800 ms after you stop typing.
- Only one save is in flight at a time. If you keep typing while a save is running, those changes are queued and sent right after.
- Every save includes the `updatedAt` it was based on. The server only writes if that still matches what's in the database. If someone else saved in the meantime, it returns a **409** instead of overwriting.
- On a 409, the editor stops saving and shows a banner with a Reload button. Your local changes aren't thrown away silently.
- When you leave the page or switch tabs, it flushes whatever is pending. Small saves use `keepalive` so they survive the page closing. Large documents skip it, because browsers reject keepalive requests over 64 KB.
- If the network drops or the server errors, it keeps the pending change and retries every 5 seconds.

So two people editing the same doc at the same moment will see a conflict banner rather than a merge. That's a deliberate limit, covered below.

## Login

Login is intentionally simple, but I built it the way real auth works:

- Three seeded users with salted scrypt password hashes.
- Logging in sets an httpOnly cookie containing the user id plus an HMAC signature. It's sameSite=lax, secure in production and lasts 7 days.
- The signature is checked with a timing-safe comparison, and a missing or tampered cookie gets a 401.
- `proxy.ts` only checks that the cookie exists, for quick redirects. The real check happens in the routes.

There's no sign-up, password reset, rate limiting or way to revoke sessions. I didn't need any of that to demonstrate sharing.

## Same database code everywhere

Local dev, production and the tests all use the same client and the same schema code. Locally it's `file:./data/inkwell.db`, in production it's a Turso URL, and the tests use an in-memory database.

One thing I ran into: on Turso every request can land on a fresh connection, so I couldn't rely on SQLite's foreign key cascade to clean up shares when a document is deleted. I delete the shares and the document together in one batch instead.

## What I prioritized

1. A good editing experience: a real toolbar, shortcuts and alignment, not a textarea.
2. Getting access control right, enforced on the server and tested for each role.
3. Not losing work: autosave, conflict detection and flushing when you leave.
4. Import that actually keeps formatting, for `.txt`, `.md` and `.docx`.

## What I cut on purpose

- **Real-time co-editing.** This is the biggest one. Doing it properly means a CRDT like Yjs and a websocket server, which doesn't fit well on serverless hosting or in this timebox. Conflict detection was the honest middle ground.
- Comments and suggestion mode.
- Version history. Only the latest content is kept.
- Real sign-up and auth.
- Attachments and images.
- Dark mode.
- Pagination on the dashboard. Everything loads in one request, which is fine at this scale.

## With another 2 to 4 hours

- Live co-editing and presence with Yjs and a Hocuspocus server.
- Version history: save a snapshot on each save and let people restore one.
- Comments anchored to a piece of text.
- A Playwright end-to-end test for the whole share flow.
- Rate limiting on login and import.
