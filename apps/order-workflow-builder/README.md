# Order Workflow Builder

Single-user browser demo of a drag-and-drop workflow canvas for sample e-commerce fulfillment. No API keys, backend, or real customer data.

## Run

```bash
cd apps/order-workflow-builder && bun install && bun run dev
```

Then open the local Vite URL shown in the terminal.

## What you can do

- Switch between the **E-commerce fulfillment** and **AI Content Pipeline** presets
- Add Trigger, Action, Decision, and Notification nodes from the palette
- Drag nodes, connect or disconnect labeled edges, zoom, fit view, and use the minimap
- Edit title, assignee, SLA, notes, and node type in the right-hand inspector
- Click **Simulate Run** to step through the graph with animated edges
- Rely on `localStorage` auto-save, or export and import JSON

## Scripts

- `bun run dev` — start the Vite dev server
- `bun run build` — typecheck and produce a production build
- `bun run preview` — preview the production build
