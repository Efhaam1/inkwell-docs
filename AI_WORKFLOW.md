# AI workflow

## Tools and roles

- **Claude Code** was the primary tool.
- An orchestrator model, **Claude Opus 5.5**, acted as tech lead. It wrote `SPEC.md` (API contract, data model, permission rules, file ownership) and the frozen shared types file `src/lib/types.ts`. It then dispatched parallel subagents:
  - a **Claude Sonnet** agent for the backend (database, auth, API routes, tests);
  - a **Claude Sonnet** agent for the frontend (UI and editor), which used the "impeccable" UI design skill for design direction;
  - a **Claude Haiku** agent to draft these documents.
- The orchestrator reviewed, integrated, and verified all output.

## Where AI sped things up

- Building backend and frontend in parallel against a written contract, so the two sides agreed on shapes before either was written.
- Boilerplate route handlers with zod validation.
- Test scaffolding, including a small zip writer that generates a real `.docx` fixture for the import tests.
- UI component volume: dashboard rows, dialogs, toolbar buttons, and form states.

## What was changed or rejected

- **Storage format.** The orchestrator rejected storing ProseMirror JSON in favor of sanitized HTML, decided up front, for import simplicity and XSS safety.
- **Next.js 16 `cacheComponents`.** The scaffold enabled this flag, which made the build prerender cookie-reading API handlers and log errors. The agents worked around it with Suspense boundaries. The orchestrator removed the flag instead, since the app is fully dynamic.
- **Word counter.** The generated counter used TipTap's `useEditorState` and stayed at "0 words". Manual browser testing caught it. It was replaced with state updated on editor create and update.
- **Dashboard overflow.** Rows overflowed their column because a CSS grid track grew to fit truncated text. This was caught visually and fixed with `grid-cols-1` (`minmax(0,1fr)`).
- **Excerpts.** Excerpts repeated the document title, because documents start with an H1 of the title. Excerpts now strip it.
- **Review pass after the build.** A separate review agent read the whole codebase and fixed real bugs. Autosave sent `keepalive` on every save, and browsers reject keepalive bodies over 64 KB, so large documents failed to save. Imports could produce content over the 1 MB save limit. Markdown `~~strikethrough~~` was stripped on import. Document deletion relied on a foreign-key cascade that does not run on Turso's per-request connections. The session secret silently fell back to a public dev value. The agent also removed dead code, scaffold assets, and three duplicated helpers. Each fix was re-verified with types, lint, tests, and a build before redeploying.
- **Deploy step.** A deploy step that would accept third-party marketplace terms was held for explicit human approval rather than run automatically.

## Verification

- `tsc --noEmit`, ESLint, the 36 vitest tests, and a production `next build`.
- A curl smoke test of every API route, including negative cases: 401 without a session, 403 for a viewer's edit, 404 for a document not shared with the caller, 409 for a stale save, 415 for an unsupported file, and XSS payloads stripped from stored content.
- A manual browser walkthrough: login, edit, autosave, reload and confirm persistence, share dialog, viewer read-only view, and Markdown import.
- A final check of the deployed URL.

## Closing

AI wrote most of the lines. Judgment on scope, the data model, access semantics, and what counts as done stayed with the human and the orchestrator. Every agent output was verified rather than trusted.
