# Inkwell — build spec (source of truth for all agents)

Lightweight collaborative document editor (Google-Docs-inspired) for a 4–6h take-home assessment.
Evaluated on: coherent product slice, full-stack execution, editor quality, file upload, sharing,
persistence, deployment, code clarity, tests, tradeoff awareness. Depth over breadth.

Stack (already installed — do not add heavy deps without reason):
Next.js 16 App Router (src/, TS, Tailwind v4) · TipTap v3 (`@tiptap/react`, `@tiptap/starter-kit` — v3 StarterKit
already includes Underline + Link; `@tiptap/extension-placeholder`, `@tiptap/extension-text-align`) · `@libsql/client`
(SQLite file locally, Turso in production — same code path) · zod v4 · sanitize-html · mammoth (.docx) · marked (.md) ·
turndown (HTML→Markdown export) · lucide-react icons · vitest.

**Next.js 16 has breaking changes vs your training data.** Read `node_modules/next/dist/docs/` for anything you are
unsure of (e.g. `middleware.ts` is renamed `proxy.ts`; route handler `params` is a Promise; `cookies()` is async).

## Shared contract
`src/lib/types.ts` — already written. Both sides import from it. Do not change shapes.

## Data model (SQLite / libSQL)
```
users(id TEXT PK, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, color TEXT NOT NULL, password_hash TEXT NOT NULL)
documents(id TEXT PK, title TEXT NOT NULL, content TEXT NOT NULL DEFAULT '', owner_id TEXT NOT NULL REFERENCES users(id),
          created_at TEXT NOT NULL, updated_at TEXT NOT NULL)
document_shares(document_id TEXT REFERENCES documents(id) ON DELETE CASCADE, user_id TEXT REFERENCES users(id),
                role TEXT NOT NULL CHECK(role IN ('viewer','editor')), created_at TEXT NOT NULL,
                PRIMARY KEY(document_id, user_id))
```
Content is stored as **sanitized HTML** (allowlist: p, br, h1, h2, h3, strong, b, em, i, u, s, ul, ol, li, blockquote,
code, pre, hr, a[href|target|rel]; style text-align only on p/h1-h3). Deliberate tradeoff: HTML is what TipTap loads/emits
natively, makes server-side import trivial, and sanitizing on every write keeps shared docs XSS-safe.

Schema migration + seed run idempotently on first DB access (`CREATE TABLE IF NOT EXISTS`, `INSERT OR IGNORE`).
Seeded demo users (password for all: `inkwell-demo`):
- Alice Chen   alice@inkwell.dev   #6366f1
- Bob Okafor   bob@inkwell.dev     #f59e0b
- Carol Ruiz   carol@inkwell.dev   #10b981
Seed also creates 2 sample docs: "Q3 Planning Notes" (owned by Alice, shared with Bob as editor, Carol as viewer) and
"Onboarding Checklist" (owned by Bob, shared with Alice as viewer) — with real rich content (headings, lists, bold) so
the demo is instantly meaningful. Only seed docs if the documents table is empty.

Env: `DATABASE_URL` (default `file:./data/inkwell.db`; `libsql://...` for Turso), `DATABASE_AUTH_TOKEN` (optional),
`SESSION_SECRET` (default dev secret, warn in prod if missing). Tests use `file::memory:` / `:memory:`.

## Auth (mocked but real-shaped)
Cookie `inkwell_session` = `<userId>.<HMAC-SHA256(userId, SESSION_SECRET) base64url>`, httpOnly, sameSite=lax,
secure in production, 7-day maxAge. Passwords hashed with node `crypto.scrypt` (salted). Use node:crypto, not jose.
- `POST /api/auth/login` `{email, password}` → `{user: PublicUser}`; 401 `{error:"Invalid email or password"}`
- `POST /api/auth/logout` → 204
- `GET  /api/auth/me` → `{user: PublicUser}` or 401
- `GET  /api/users` (authed) → `{users: PublicUser[]}` all users except self (for share dialog suggestions)
`src/proxy.ts`: redirect unauthenticated page requests to `/login` (cookie presence check only; real verification
happens in route handlers / server components). Let `/login`, `/api/auth/*`, `/_next/*`, static files through.

## Permissions (pure functions in `src/lib/permissions.ts`)
- view: owner | editor | viewer · edit content/title: owner | editor · share/unshare/delete: owner only.
- No access → **404** (don't leak existence). Has access but insufficient role → **403**.

## Documents API (all authed; 401 JSON when no/invalid session)
- `GET /api/documents` → `DocListResponse` (owned + shared-with-me, each sorted by updatedAt desc)
- `POST /api/documents` `{title?, content?}` → 201 `DocDetail` (default title "Untitled document")
- `GET /api/documents/:id` → `DocDetail`
- `PATCH /api/documents/:id` `{title?, content?, baseUpdatedAt?}` → `DocDetail`. If `baseUpdatedAt` is given and differs
  from stored `updated_at` → 409 `{code:"CONFLICT", error:"This document was changed by someone else. Reload to see the latest version."}`.
  Title trimmed, 1..200 chars. Content ≤ 1MB, sanitized.
- `DELETE /api/documents/:id` → 204 (owner only)
- `GET /api/documents/:id/shares` → `SharesResponse` (any role may view collaborators)
- `POST /api/documents/:id/shares` `{email, role: 'viewer'|'editor'}` → 201 `ShareEntry` (owner only; upsert role;
  400 if sharing with self/owner; 404 `"No user with that email"`)
- `DELETE /api/documents/:id/shares/:userId` → 204 (owner only)
- `GET /api/documents/:id/export?format=md|html` → file download (Content-Disposition attachment), any role.

## File import (the upload feature)
Supported: `.txt`, `.md`/`.markdown`, `.docx`, max 5MB. Anything else → 415 `UNSUPPORTED_FILE` with a clear message.
- `POST /api/import` multipart `file` → creates a **new document** owned by caller, title = filename sans extension →
  201 `DocDetail`.
- `POST /api/import?documentId=:id` multipart `file` → **does not save**; returns `{html}` (sanitized) for the editor to
  insert at the cursor (caller must have edit rights on that doc).
Conversion lives in `src/lib/import.ts`: txt → escaped paragraphs (blank-line separated, single newlines → <br>),
md → marked → sanitize, docx → mammoth.convertToHtml → sanitize. Detect by extension, validate size.

## Errors / validation
All route handlers: zod-validate bodies, return `ApiError` JSON with correct status, never leak stack traces; wrap
unexpected errors → 500 `INTERNAL` and `console.error`. Shared helper in `src/lib/http.ts`.

## UI (pages)
- `/login` — product-quality login: seeded demo accounts shown as one-click cards (fills + submits), plus email/password form.
- `/` — dashboard: header (logo, user avatar menu w/ logout), "New document" + "Import file" (states supported types &
  5MB limit), two clearly distinguished sections: **My documents** and **Shared with me** (owner avatar + role badge
  Viewer/Editor). Doc cards/rows: title, excerpt, updated relative time, sharedWithCount. Owner can delete (confirm via
  in-app dialog, NOT window.confirm). Empty states. Drag-and-drop import onto the dashboard is a nice touch.
- `/documents/[id]` — editor: top bar (back, inline-editable title, save status "Saving… / Saved / Offline-error /
  View only", collaborators avatar stack, Share button (owner only; others see "Shared by X"), overflow: Export .md /
  .html, Import into document). Sticky formatting toolbar: undo/redo, block type select (Normal, H1, H2, H3), bold,
  italic, underline, strike, bullet list, numbered list, blockquote, align left/center/right, clear formatting; active
  states. Keyboard shortcuts work (TipTap default). Page-like canvas (centered paper, ~816px). Autosave debounced
  ~800ms + save on blur/unload; title saves on blur/Enter. Viewers get a read-only editor (toolbar hidden/disabled) and a
  "View only" pill. 409 conflict → non-blocking banner with Reload button. Word count in footer.
- Share dialog: add by email (with suggestions from `/api/users`), role select, current collaborators list with role
  change + remove, owner row shown. Inline errors.
- Toasts for success/errors. Keyboard accessible, focus states, responsive down to mobile.

## Testing
`vitest` (`npm test`). Must include: permissions unit tests; repository/integration tests against an in-memory libSQL DB
covering create → share → viewer cannot edit → non-shared user gets not-found → owned/shared listing; import conversion
tests (md headings/lists preserved, txt escaping, `<script>` stripped by sanitizer, unsupported extension rejected).

## File ownership (parallel agents — stay in your lane)
- Backend agent: `src/lib/**` (except types.ts is frozen), `src/app/api/**`, `src/proxy.ts`, `tests/**`,
  `vitest.config.ts`, package.json scripts, `.env.example`, `data/.gitkeep`.
- Frontend agent: `src/app/page.tsx`, `src/app/login/**`, `src/app/documents/**`, `src/app/layout.tsx`,
  `src/app/globals.css`, `src/components/**`, `src/hooks/**`, `public/**`. Frontend calls the API via fetch only
  (client-side), plus may call `src/lib/session.ts#getCurrentUser()` in server components (backend provides it with
  signature `getCurrentUser(): Promise<PublicUser | null>`).
- Nobody edits SPEC.md or types.ts.
