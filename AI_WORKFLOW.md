# How I used AI

## Tools

I used Claude Code for most of this project. Before any code was written, I had it put together a spec (`SPEC.md`) with the API, the data model, the permission rules and which files each part of the work owned, plus a shared types file (`src/lib/types.ts`) that both sides had to stick to. Then I split the build across separate agents: one on the backend (database, auth, API, tests), one on the frontend (UI and editor), and a lighter one to draft the docs. I reviewed what came back, integrated it, and tested it myself.

## Where it actually saved time

- Building the backend and frontend at the same time. Because both were working from the same written contract, the two sides fit together on the first try.
- Route handlers and validation, which are repetitive to write by hand.
- Tests, including a small helper that builds a real `.docx` file so the import tests aren't faked.
- The volume of UI: the dashboard rows, dialogs, toolbar buttons and all the loading, empty and error states.

## What I changed or threw out

- **Storage format.** I decided up front to store sanitized HTML instead of ProseMirror JSON, mainly to keep imports simple and shared content safe.
- **A Next.js setting.** The project template turned on a caching feature (`cacheComponents`) that made the build try to pre-render routes that read cookies, and it logged errors. The agents worked around it. I turned the setting off instead, since nothing in this app is static.
- **Word count.** The generated counter stayed at "0 words". I caught it while clicking through the app and rewrote it to update whenever the editor changes.
- **Dashboard layout.** Document rows were spilling outside their column because of how the CSS grid sized long text. I spotted it on screen and fixed the grid.
- **Previews.** The preview text on the dashboard repeated each document's title, because docs start with the title as a heading. I strip that now.
- **A review pass afterwards.** I had the whole codebase reviewed and it found real bugs:
  - Autosave sent every save with a browser flag that has a 64 KB limit, so big documents failed to save.
  - Imports could produce documents too large to save.
  - Markdown strikethrough got stripped on import.
  - Deleting a document relied on a database cascade that doesn't run on Turso.
  - The session secret could quietly fall back to the public dev value.

  It also removed dead code and leftover template files. I checked each fix before redeploying.
- **Deploy permissions.** Anything that touched my accounts, like accepting the Turso terms on Vercel, I did myself rather than letting it happen automatically.

## How I checked it

- Type checking, linting, the 36 tests and a production build, every time something changed.
- Calling every API route by hand, including the failure cases: logged out (401), a viewer trying to edit (403), someone opening a doc they weren't given (404), a stale save (409), an unsupported file (415), and making sure script tags get stripped.
- Clicking through the real app in the browser: logging in, editing, refreshing to make sure it saved, sharing, checking the viewer's read-only view, and importing a file.
- Doing the same checks again on the live site after each deploy.

## Overall

AI wrote most of the lines here. The decisions about scope, the data model, how access should work and when something was actually done stayed with me, and I didn't treat anything it produced as finished until I'd checked it myself.
