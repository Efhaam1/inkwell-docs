# Inkwell

Inkwell is a small collaborative document editor I built for the Ajaia take-home. You can write rich-text docs, import files, share them with other people as viewers or editors, and export them again. It runs on Next.js 16, TipTap v3 and libSQL (a SQLite file locally, Turso in production).

Live app: https://inkwell-docs-ruby.vercel.app
Walkthrough video: https://youtu.be/x0s797MXPRI

## Demo accounts

I seeded three users so the sharing flow can be tested without signing up. They all use the password `inkwell-demo`.

| Email | Name | What they have |
| --- | --- | --- |
| alice@inkwell.dev | Alice Chen | Owns "Q3 Planning Notes", can view "Onboarding Checklist" |
| bob@inkwell.dev | Bob Okafor | Editor on "Q3 Planning Notes", owns "Onboarding Checklist" |
| carol@inkwell.dev | Carol Ruiz | Viewer on "Q3 Planning Notes" |

The quickest way to see sharing work: log in as Alice, open "Q3 Planning Notes" and click Share. You'll see Bob as an editor and Carol as a viewer. Then sign out and log in as Carol. The doc shows up under "Shared with me" with a View only badge, and when she opens it the toolbar is gone and the editor is read-only.

## What it does

- Create, rename, edit and delete documents. The title saves when you press Enter or click away.
- Autosave while you type (about 800 ms after you stop), with a Saving / Saved indicator.
- Formatting: bold, italic, underline, strikethrough, H1 to H3, bulleted and numbered lists, quotes, left/center/right alignment, undo/redo and clear formatting. The usual keyboard shortcuts work.
- Import `.txt`, `.md` and `.docx` files up to 5 MB, either as a new document or into the doc you have open.
- Share with someone by email as a Viewer or Editor, change their role or remove them.
- The dashboard keeps "My documents" and "Shared with me" apart, so it's always clear what you own.
- Export any doc as Markdown or HTML.
- If someone else saved the doc after you opened it, your save is rejected and you get a banner asking you to reload, instead of one of you silently losing work.

## Running it locally

You need Node 20 or newer. I built and tested it on Node 24.

```bash
npm install
npm run dev
```

Then open http://localhost:3000 and pick one of the demo accounts. There's nothing else to set up: the SQLite database gets created at `data/inkwell.db` on first run and seeded with the demo users and two sample docs. To start fresh, stop the server and delete that file. If you want to override anything, copy `.env.example` to `.env.local`.

Other scripts:

| Command | What it does |
| --- | --- |
| `npm run build` / `npm run start` | Production build and serve |
| `npm test` | Runs the test suite once |
| `npm run lint` | ESLint |

## Tests

`npm test` runs 36 tests in five files:

- `permissions.test.ts` covers the role rules.
- `auth.test.ts` covers password hashing and the signed session cookie.
- `sanitize.test.ts` covers the HTML allowlist.
- `import.test.ts` covers `.txt`, `.md` and a real `.docx` (generated in the test), plus bad files, unsupported types and oversized files.
- `documents.test.ts` runs against an in-memory database and walks through creating a doc, sharing it, a viewer trying to edit, someone without access getting a 404, the owned/shared lists and the stale-save check.

## File upload

| Type | Extensions | Limit | What happens |
| --- | --- | --- | --- |
| Plain text | `.txt` | 5 MB | Blank lines become paragraphs, any HTML in the file is escaped |
| Markdown | `.md`, `.markdown` | 5 MB | Converted with `marked`, then sanitized |
| Word | `.docx` | 5 MB | Converted with `mammoth`, then sanitized. Headings, bold and lists carry over |

Anything else gets rejected with a message listing what is supported. The same limits are shown in the app next to the Import button. There are two files in `samples/` if you want something to try it with.

## Deploying

I deployed it on Vercel with a Turso database. The Vercel Turso integration adds `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` to the project, and the app picks those up automatically on Vercel. You can also set `DATABASE_URL` and `DATABASE_AUTH_TOKEN` yourself to point at any libSQL database.

You also need `SESSION_SECRET` set to a long random string (for example `openssl rand -base64 32`). Locally the app falls back to a dev secret, but on Vercel it refuses to start without one, since the dev secret is public in this repo.

The Turso variables are only read on Vercel, so pulling the env file down with `vercel env pull` won't point your local copy at the production database.

## Where things are

```
src/
  app/          pages (login, dashboard, editor) and the API routes under app/api
  components/   dashboard, editor (toolbar, share dialog, save status) and shared bits
  hooks/        autosave and small UI hooks
  lib/          server code: database, seed data, auth, permissions, documents,
                import/export, sanitizing, validation, shared types
  proxy.ts      sends logged-out page requests to /login
tests/          the test suites
samples/        files to try the importer with
```

[ARCHITECTURE.md](./ARCHITECTURE.md) explains how it's put together and what I chose to leave out. [AI_WORKFLOW.md](./AI_WORKFLOW.md) covers how I used AI while building it.
