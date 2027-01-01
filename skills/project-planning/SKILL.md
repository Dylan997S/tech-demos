# Project planning

Opinionated Bun + shadcn/ui MVP-first workflow for a new demo in this monorepo.

## When to use

Use this skill before scaffolding any `apps/<slug>/` demo. Write `apps/<slug>/PLAN.md` first, then implement only what the plan includes.

## PLAN.md template

Keep the plan concise and falsifiable. Include every section below.

### Goal

One sentence: who can do what, on which device, with what constraint.

### Single-user MVP

What a single person can complete in one sitting. Then list **explicit outs**, at minimum:

- no auth
- no cloud transcription / no hosted inference API
- no translation
- no backend

Add any other outs that keep the demo small.

### Vertical slices

Outcome-oriented tasks. Each slice is a user-visible result, not a layer:

1. User can …
2. User can …

Order slices so the first one already proves the core loop.

### Scaffold

- Create the app with the official generator: `bunx create-vite` (React + TypeScript) unless the goal requires another official `bunx create-*` template.
- Skip the generator’s install if needed, then add `bunfig.toml` **before** `bun install` / `bun add`:

  ```toml
  [install]
  minimumReleaseAge = 259200
  ```

- Initialize **shadcn/ui** with a **minimalist preset**. Add only the components the slices need.

### Stack

List each choice with a one-line rationale. Typical defaults:

- **Bun** — install, scripts, and local runtime in one tool.
- **Vite + React + TypeScript** — fast standalone SPA with typed UI state.
- **shadcn/ui (minimalist preset)** — accessible primitives without a heavy design system.
- Domain library (for example TinyASR WebAssembly) — the reason this demo exists.

### Deferred

Name what is intentionally later, for example preview deploys, multi-model switching, or custom vocab. Do not implement deferred items in the MVP.

## Rules

- Prefer a working vertical slice over infrastructure.
- No secrets, no backend, no real customer data.
- The app must run with `bun install && bun run dev` inside `apps/<slug>/`.
