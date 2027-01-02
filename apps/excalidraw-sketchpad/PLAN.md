# Excalidraw Sketchpad — MVP Plan

## Goal

Ship a single-user, offline-capable browser whiteboard studio that opens on a hand-drawn architecture sample and lets one person sketch, switch boards, and export without accounts or a backend.

## MVP scope

**In**
- Vite + React + TypeScript studio wrapping `@excalidraw/excalidraw`
- Preloaded “Local-First Web App Architecture” sample, plus Product Wireframe, Mind Map, and Blank Board templates
- Multi-board manager persisted in `localStorage` (create, rename, duplicate, delete, switch)
- Export PNG, SVG, and `.excalidraw` JSON; import `.excalidraw` JSON
- Self-hosted Excalidraw fonts/assets via `EXCALIDRAW_ASSET_PATH`
- shadcn/ui chrome for the board manager and actions

**Out**
- Multiplayer, collaboration rooms, or any sync server
- Accounts, API keys, cloud storage, or a backend
- Comments, version history, presentation mode, or plugin marketplace
- Mobile-first layout (desktop studio is the target)

## Vertical slices

1. **Canvas boots** — Excalidraw renders with local fonts and the architecture sample visible.
2. **Templates** — User can start from architecture, wireframe, mind map, or a blank board.
3. **Boards persist** — Create/rename/duplicate/delete/switch boards; reload restores the same set from `localStorage`.
4. **Files in and out** — One-click PNG/SVG/`.excalidraw` export and `.excalidraw` import.
5. **Studio chrome** — Top/side board manager stays out of the drawing surface and remains usable on a laptop viewport.

## Stack

- **Vite + React + TypeScript** — Fast local studio with typed Excalidraw APIs.
- **Bun** — Install and scripts for this self-contained app.
- **@excalidraw/excalidraw** — Production-quality hand-drawn canvas without building a renderer.
- **shadcn/ui (Lyra preset)** — Square, minimal chrome that stays out of the drawing surface.
- **localStorage** — Zero-backend persistence for a single browser profile.
- **Self-hosted Excalidraw fonts** — Diagrams keep Virgil/hand-drawn type without CDN dependency.

## Deferred

- IndexedDB for large image-heavy boards
- Custom shape libraries hosted locally
- Dark theme toggle across chrome + canvas
- Keyboard command palette
- Share links or file-system access API
