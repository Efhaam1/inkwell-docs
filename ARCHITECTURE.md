# Architecture

## Stack and why

- **Next.js 16 (App Router, TypeScript)**: pages and API route handlers in one app, so the demo deploys as one unit.
- **TipTap v3 on ProseMirror**: a mature rich-text editor with the formatting set needed here (headings, lists, quote, alignment, underline, strike). Its native format is ProseMirror JSON, but it also loads and emits HTML, which shaped the storage decision below.
- **libSQL (`@libsql/client`)**: SQLite as a file locally and Turso in production. The same driver and SQL run in both places.
- **zod v4**: validates every request body at the route boundary.
- **sanitize-html**: enforces the content allowlist on every write and import.
- **mammoth (.docx), marked (.md), turndown (HTML to Markdown)**: import and export conversions.
- **Tailwind v4, lucide-react, vitest**: styling, icons, and tests.

## Request flow

```
Browser
  │  page request ──► proxy.ts (cookie present? else redirect to /login)
  │                       │
  │                       ▼
  │              Server component / route handler
  │                       │  requireUser(): verify HMAC-signed cookie, load user
  │                       ▼
  │              lib/documents.ts  ──► loadAccess(): one query joining
  │                       │            documents, owner, and the caller's share row
  │                       │            resolveRole() ──► permissions.ts (canView / canEdit / canManage)
  │                       ▼
  │              libSQL (file locally, Turso in production)
  │
  └─ editor (TipTap) ── useDocumentSaver ── PATCH /api/documents/:id ──► same path
```

Route handlers are wrapped by `route()` in `lib/http.ts`, which maps typed errors to status codes and JSON bodies and turns unexpected errors into a generic 500 (logged server-side, no stack trace in the response).

## Data model

Three tables (`lib/db.ts`):

- `users (id, email unique, name, color, password_hash)`
- `documents (id, title, content, owner_id → users, created_at, updated_at)`. `content` is sanitized HTML.
- `document_shares (document_id → documents ON DELETE CASCADE, user_id → users, role in {viewer, editor}, created_at)`, primary key `(document_id, user_id)`.

Ownership is a column on `documents`, not a share row. The owner is never in `document_shares`, which keeps "owner" a single source of truth. Schema creation is idempotent (`CREATE TABLE IF NOT EXISTS`), and demo users are inserted with `INSERT OR IGNORE` on each database open.

## Access model

Roles are `owner`, `editor`, and `viewer`:

| Action | Owner | Editor | Viewer |
| --- | --- | --- | --- |
| View document | yes | yes | yes |
| Edit title and content | yes | yes | no |
| Share, change roles, remove people | yes | no | no |
| Delete document | yes | no | no |

Rules:

- **No access returns 404**, so the API does not reveal that a document exists.
- **Access without the required role returns 403.**
- Checks run in the repository layer (`lib/documents.ts`), not in the UI. `loadAccess()` resolves the role once per request, and every mutating function checks it before writing. Hiding buttons in the UI is only a convenience; a viewer who calls the API directly gets 403.
- The pure functions in `lib/permissions.ts` are unit-tested separately from the repository tests.

## Content storage: sanitized HTML

Documents are stored as HTML from the editor's allowlist (`p, br, h1–h3, strong, b, em, i, u, s, ul, ol, li, blockquote, code, pre, hr, a`, with `text-align` only on block tags).

Why:

- TipTap loads and emits HTML natively, so the client needs no conversion layer.
- Server-side import is simple. `.txt`, `.md`, and `.docx` each become HTML, which is then sanitized and stored. No ProseMirror schema has to be reproduced on the server.
- Sanitizing on every write (`createDocument`, `updateDocument`, and import) means shared content is safe to render for every collaborator. Only the allowlist can reach the database.

Tradeoff: HTML is less structured than ProseMirror JSON. Schema-aware operations such as step-based merging, collaborative transforms, or custom node types are harder on HTML. Those are the features a CRDT-based design would need anyway, and they are listed under "not built" below.

## Autosave and concurrency

The editor saves through `hooks/use-document-saver.ts`:

- Each edit is debounced by about 800 ms.
- Only one `PATCH` is in flight at a time. Edits made while a save is running are merged into one pending patch and sent after the current request completes, using the `updatedAt` from the latest response.
- Each `PATCH` sends `baseUpdatedAt`. The server compares it with the stored `updated_at`, and the update is a compare-and-swap (`WHERE updated_at = ?`). If either check fails, the server returns **409** instead of overwriting.
- On 409 the saver stops sending and the editor shows a non-blocking banner with a Reload button. The user's unsaved local copy is not discarded silently.
- Saves are flushed on window `blur`, `beforeunload`, `pagehide`, and when the page becomes hidden. Those requests use `keepalive: true` so they can finish during unload.
- Network and 5xx errors keep the pending patch and retry after 5 seconds.

Conflict detection is last-write-wins with a stale-write check. Two people editing the same document at once will get a conflict banner rather than a merge.

## Mocked auth

Auth is intentionally minimal but real in shape:

- Three seeded users with scrypt password hashes (`crypto.scrypt`, per-user salt).
- Login sets an `inkwell_session` cookie containing `<userId>.<HMAC-SHA256(userId)>`. It is httpOnly, sameSite=lax, secure in production, and lasts 7 days.
- Verification uses `timingSafeEqual`. A tampered or missing cookie yields 401.
- `proxy.ts` checks only that the cookie is present, for fast redirects. Real verification happens in route handlers and server components.

This is not production auth. There is no sign-up, password reset, rate limiting, or session revocation.

## One database path

Local development and production use the same code: `createClient({ url, authToken })` with the same schema and seed. Locally the URL is `file:./data/inkwell.db`; in production it is a `libsql://` Turso URL. Tests use `file::memory:` with the same schema code. This avoids "works on my machine" divergence between a local SQLite and a hosted database with different behavior.

## What was prioritized

1. **Editing depth.** A real toolbar, keyboard shortcuts, and alignment rather than a plain textarea.
2. **Access correctness.** Enforced in the repository layer, with tests for each role.
3. **Persistence.** Autosave with conflict detection, flushed on unload.
4. **Import.** `.txt`, `.md`, and `.docx`, converted and sanitized on the server.

## What was deliberately cut

- **Real-time co-editing (CRDT / Yjs).** Replaced by last-write-wins with conflict detection. Co-editing would be the largest addition and needs a different content model.
- **Comments and suggestions.**
- **Version history.** Only the current content is stored.
- **Real auth and sign-up.** Seeded users with a signed cookie, as described above.
- **Attachments and image embedding.**
- **Dark mode.**
- **Pagination.** The dashboard loads all owned and shared documents in one request, which is fine at demo scale.

## With another 2 to 4 hours

- Yjs with a Hocuspocus server for real-time co-editing and presence. This replaces the 409 path for live sessions.
- Version history: snapshot the document on save and allow restore.
- Comments anchored to text ranges.
- A Playwright end-to-end test for the share flow (owner shares, viewer sees read-only).
- Rate limiting on import and login.
