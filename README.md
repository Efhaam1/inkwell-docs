# Inkwell

Inkwell is a lightweight collaborative document editor: rich-text docs, file import, sharing with viewer and editor roles, and export. It is built with Next.js 16, TipTap v3, and libSQL (SQLite locally, Turso in production).

**Live demo:** https://inkwell-docs-ruby.vercel.app

## Demo accounts

All accounts use the password `inkwell-demo`.

| Email | Name | Role in the seed data |
| --- | --- | --- |
| alice@inkwell.dev | Alice Chen | Owner of "Q3 Planning Notes"; viewer on "Onboarding Checklist" |
| bob@inkwell.dev | Bob Okafor | Editor on "Q3 Planning Notes"; owner of "Onboarding Checklist" |
| carol@inkwell.dev | Carol Ruiz | Viewer on "Q3 Planning Notes" |

### How to review sharing in 2 minutes

1. Log in as Alice (alice@inkwell.dev).
2. Open "Q3 Planning Notes" and click Share to see the collaborators list (Bob as editor, Carol as viewer).
3. Sign out, then log in as Carol.
4. The document appears under **Shared with me** with a "View only" badge. Opening it gives a read-only editor with a "View only" pill and no formatting toolbar.

## Features

- Create, rename, edit, and delete documents. Titles save on blur or Enter.
- Autosave while typing (debounced about 800 ms), with a save status indicator (Saving / Saved).
- Formatting: bold, italic, underline, strikethrough, headings (H1 to H3), bulleted and numbered lists, quote, left/center/right alignment, undo/redo, and clear formatting. Keyboard shortcuts follow TipTap defaults.
- Word count in the editor footer.
- Import `.txt`, `.md` / `.markdown`, and `.docx` files, up to 5 MB. An import creates a new document, or inserts the content at the cursor of the current document.
- Sharing with Viewer or Editor roles. Owners can add people by email (with suggestions), change roles, and remove people.
- Dashboard with **My documents** and **Shared with me** sections, each showing an excerpt, "Edited" time, and share counts or role badges.
- Export a document as Markdown (`.md`) or standalone HTML (`.html`).
- Conflict detection: if a document changed since it was loaded, the next save returns 409 and the editor shows a non-blocking banner with a Reload button.

## Local setup

Requirements: Node 20 or newer. Developed and tested on Node 24.

```bash
npm install
cp .env.example .env.local   # optional; the defaults work locally
npm run dev
```

Open http://localhost:3000 and pick a demo account.

The SQLite database is created at `data/inkwell.db` on first run and seeded with the three demo users and the two sample documents. To reset the data, stop the server and delete that file.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Next.js dev server on port 3000 |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm test` | Run the vitest suite once |
| `npm run lint` | Run ESLint |

## Tests

`npm test` runs 36 tests across five files:

- `permissions.test.ts`: role resolution and capability checks.
- `auth.test.ts`: scrypt password hashing and signed session cookies.
- `sanitize.test.ts`: the HTML allowlist and text extraction.
- `import.test.ts`: `.txt`, `.md`, and a real generated `.docx` (converted with mammoth), plus rejection of corrupted files, unsupported extensions, and oversized files.
- `documents.test.ts`: repository integration tests on an in-memory libSQL database. These cover create, share, viewer read-only behavior, 404 for non-shared users, owned and shared listings, stale-write (409) detection, and sharing rules.

## Deployment

The app is designed for Vercel with a Turso database.

1. Create a Turso database and note its `libsql://...` URL and an auth token.
2. Set these environment variables in Vercel:
   - `DATABASE_URL=libsql://...`
   - `DATABASE_AUTH_TOKEN=...`
   - `SESSION_SECRET=...` (a long random value, for example from `openssl rand -base64 32`)
   If the Vercel Turso integration is installed instead, it injects `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN`; these are used on Vercel when `DATABASE_URL` is not set (never locally, so a pulled `.env.local` keeps local dev on the SQLite file).
3. Deploy. The same libSQL code path runs locally (file) and in production (Turso).

If `SESSION_SECRET` is unset, the app falls back to a development secret and logs a warning in production.

## Supported upload types

| Type | Extensions | Limit | Notes |
| --- | --- | --- | --- |
| Plain text | `.txt` | 5 MB | Blank lines become paragraphs; single newlines become line breaks; HTML in the file is escaped |
| Markdown | `.md`, `.markdown` | 5 MB | Converted with `marked`, then sanitized |
| Word | `.docx` | 5 MB | Converted with `mammoth`, then sanitized; headings and bold are preserved |

Any other extension is rejected with HTTP 415 and a message naming the supported types.

## Sample files

The `samples/` folder contains files to try the importer:

- `samples/notes.txt`: plain text with two paragraphs.
- `samples/meeting-notes.md`: Markdown with headings, emphasis, and lists.

## Project structure

```
src/
  app/            Pages (login, dashboard, document editor) and API route handlers
    api/          REST endpoints: auth, documents, shares, export, import, users
  components/     UI: dashboard, editor (toolbar, share dialog, save status), shared widgets
  hooks/          use-document-saver.ts (autosave, conflict handling)
  lib/            Server logic: db, seed, auth, session, permissions, documents,
                  import, export, sanitize, validation, shared types
  proxy.ts        Redirects signed-out page requests to /login
tests/            vitest suites and a helper that builds a .docx fixture
samples/          Sample import files
data/             SQLite database (created on first run)
```

## More detail

- [ARCHITECTURE.md](./ARCHITECTURE.md): stack, data model, access model, autosave design, and tradeoffs.
- [AI_WORKFLOW.md](./AI_WORKFLOW.md): how AI tools were used to build this, and what was verified or rejected.
