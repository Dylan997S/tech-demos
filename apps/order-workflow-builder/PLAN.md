# Order Workflow Builder — MVP Plan

## Goal

Give a single operator a browser-only visual builder to design, inspect, simulate, and save e-commerce fulfillment (and similar) workflows with zero backend and zero API keys.

## MVP scope (single user)

- Drag-and-drop canvas preloaded with **Inquiry → Quote → Payment → Quality Photo Check → Packing & Shipping → Follow-up**.
- Second switchable preset: **AI Content Pipeline**.
- Custom nodes: Trigger, Action, Decision/Branch, Notification, with status badges.
- Right-side inspector: title, assignee, SLA/notes, node type.
- Palette to add nodes; drag to rearrange; connect/disconnect labeled edges.
- Zoom, fit-view, minimap.
- **Simulate Run** that steps the graph with animated edge highlighting.
- Auto-save to `localStorage`; JSON export and import.

## Explicit outs

- Multi-user collaboration, auth, roles, or sharing links.
- Real payments, shipping carriers, email/SMS, or customer PII.
- Server persistence, databases, or hosted APIs.
- Undo history beyond the current session graph, version control, or comments.
- Production-grade execution engine (retries, queues, webhooks).

## Vertical slices

1. **See a flow** — Load a preset onto a React Flow canvas with typed, styled nodes.
2. **Shape the flow** — Add, move, connect, label, and delete nodes/edges; edit properties in the inspector.
3. **Watch it run** — Simulate a path through the graph with step highlighting and status badges.
4. **Keep the work** — Auto-save locally; export/import JSON; switch presets without a backend.

## Stack

| Choice | Rationale |
| --- | --- |
| Vite + React + TypeScript | Fast local demo with typed graph state and no server. |
| `@xyflow/react` | Purpose-built node/edge canvas: drag, connect, zoom, minimap. |
| shadcn/ui (minimalist preset) | Compact inspector, palette, and toolbar without custom design-system work. |
| `localStorage` + JSON files | Persistence that works offline with no accounts or secrets. |
| Bun | Install and scripts as specified for this repo. |

## Deferred

- Parallel branches during simulation with join semantics.
- Subflows, templates marketplace, and keyboard command palette.
- Dark/light theme toggle and print/PDF export.
- Accessibility audit beyond keyboard-reachable controls and labeled inputs.
