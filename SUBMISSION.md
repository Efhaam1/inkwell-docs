# Submission

- Live app: https://inkwell-docs-ruby.vercel.app
- Walkthrough video: https://youtu.be/x0s797MXPRI
- Source on GitHub: https://github.com/Efhaam1/inkwell-docs

## Logins for testing

All three accounts use the password `inkwell-demo`.

| Email | Role in the demo data |
| --- | --- |
| alice@inkwell.dev | Owns "Q3 Planning Notes" |
| bob@inkwell.dev | Editor on "Q3 Planning Notes", owns "Onboarding Checklist" |
| carol@inkwell.dev | Viewer on "Q3 Planning Notes" |

The README has a quick path for checking sharing.

## What's in this folder

- `src/`: the app (pages, API routes, components, hooks, server code)
- `tests/`: the test suites
- `samples/`: a `.txt` and a `.md` file to try the importer with
- `screenshots/`: login, dashboard, editor, share dialog and the viewer's read-only view
- Config: `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `vitest.config.ts`, `.env.example`
- `README.md`: setup, how to run it, tests and deployment
- `ARCHITECTURE.md`: how it's built and the trade-offs I made
- `AI_WORKFLOW.md`: how I used AI and how I checked its work
- `SPEC.md`: the spec I wrote at the start
- `SUBMISSION.md`: this file
- `VIDEO_URL.txt`: the link to the walkthrough

I left out `node_modules`, build output and the local database. The database is created and seeded automatically the first time you run the app.

## What works end to end

- Logging in with the demo accounts and signing out.
- The dashboard, with separate "My documents" and "Shared with me" sections, plus creating, deleting (owners only) and importing files.
- The editor: the formatting toolbar, renaming, word count and autosave with a status indicator.
- Everything persists. Refresh and it's all still there, formatting included.
- Conflict detection: a stale save gets rejected and you're asked to reload.
- Sharing by email as Viewer or Editor, changing roles and removing people. Viewers get a read-only editor.
- Access control on the server: 404 for docs you can't see, 403 for actions your role doesn't allow.
- Importing `.txt`, `.md` and `.docx` up to 5 MB, as a new doc or into the open one.
- Exporting to Markdown or HTML.
- 36 passing tests (`npm test`).

## What's missing or cut on purpose

- Real-time co-editing. If two people save at once, the second gets a conflict banner instead of a live merge, and there are no presence indicators.
- Comments and suggestions.
- Version history.
- Real authentication: no sign-up, password reset or session revocation.
- Attachments and images.
- Dark mode.
- Pagination on the dashboard.
- Rate limiting on login and import.

## What I'd build next with 2 to 4 more hours

- Live co-editing and presence with Yjs and Hocuspocus.
- Version history with restore.
- Comments tied to text selections.
- A Playwright end-to-end test for the share flow.
- Rate limiting on login and import.
