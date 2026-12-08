# Submission

**Live URL:** _LIVE_URL_

**Walkthrough video:** _VIDEO_URL_ (to be added)

## Demo credentials

Password for all accounts: `inkwell-demo`

| Email | Role in the seed data |
| --- | --- |
| alice@inkwell.dev | Owner of "Q3 Planning Notes" |
| bob@inkwell.dev | Editor on "Q3 Planning Notes"; owner of "Onboarding Checklist" |
| carol@inkwell.dev | Viewer on "Q3 Planning Notes" |

The README has a two-minute path for reviewing sharing.

## What is included

- `src/`: application source (pages, API routes, components, hooks, library code)
- `tests/`: vitest suites and the `.docx` fixture helper
- `public/`: static assets
- Root config and project files: `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `vitest.config.ts`, `.env.example`, `AGENTS.md`
- `README.md`: setup, features, scripts, tests, deployment
- `ARCHITECTURE.md`: stack, data model, access model, autosave, tradeoffs
- `AI_WORKFLOW.md`: how AI tools were used and what was verified
- `SUBMISSION.md`: this file
- `VIDEO_URL.txt`: link to the walkthrough video
- `samples/`: sample import files (`notes.txt`, `meeting-notes.md`)
- `screenshots/`: screenshots of the main views (folder to be added before submission)

Not included, because they are generated or local: `node_modules/`, `.next/`, `.vercel/`, `.git/`, `.env.local`, and `data/inkwell.db`. The database is recreated and seeded on first run.

## What is working end to end

- Login with the seeded accounts, and sign-out.
- Dashboard with My documents and Shared with me sections, plus create, delete (owner only), and import (drag-and-drop or button).
- Editor with the formatting toolbar, title editing, word count, and autosave with a Saving / Saved indicator.
- Persistence: edits survive a reload.
- Conflict detection: a stale save returns 409 and the editor shows a Reload banner.
- Sharing: owner adds people by email with Viewer or Editor role, changes roles, and removes people. Viewers get a read-only editor.
- Access control: 404 for documents a user cannot see, 403 for actions their role does not allow.
- Import of `.txt`, `.md`, and `.docx` (up to 5 MB) as a new document or into the current one.
- Export as Markdown or HTML.
- Tests: 34 passing (`npm test`).

## What is incomplete or intentionally cut

- Real-time co-editing. Two people editing at once get last-write-wins with a conflict banner, not live merging. Presence indicators are not included.
- Comments and suggestions.
- Version history.
- Real authentication: no sign-up, password reset, or session revocation. Login uses seeded accounts and a signed cookie.
- Attachments and image embedding.
- Dark mode.
- Pagination on the dashboard.
- Rate limiting on login and import.

## What I'd build next with 2 to 4 more hours

- Yjs with Hocuspocus for real-time co-editing and presence.
- Version history snapshots on save, with restore.
- Comments anchored to text ranges.
- A Playwright end-to-end test for the share flow.
- Rate limiting on import and login.
