# tech-demos

Sticky monorepo of self-contained browser tech demos.

## Layout

- One demo per `apps/<slug>/`. Each app must run standalone:
  `cd apps/<slug> && bun install && bun run dev`.
- Every app starts with `apps/<slug>/PLAN.md` following `skills/project-planning/SKILL.md`.
- Shared tracking lives in `tracking/seen-bookmarks.json`.

## Runtime and UI

- Use **Bun** as the runtime, package manager, and script runner.
- Every Bun app must include `bunfig.toml` with:

  ```toml
  [install]
  minimumReleaseAge = 259200
  ```

  Write this file **before** `bun install` or `bun add`.
- Default UI: **shadcn/ui** with a minimalist preset. Pull components on demand; do not vendor the full catalog.

## Pull requests

- On future demo PRs, cloud agents only add or update `apps/<slug>/` (plus `tracking/seen-bookmarks.json` if needed).
- Never create a new GitHub repository for a demo. All demos live in this monorepo.
- Every PR must attach **both** at least one screenshot **and** at least one video of the running app.

## Secrets and data

- Public repo. No API keys, no `.env` secrets, no real personal or business data.
