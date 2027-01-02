# Excalidraw Sketchpad

A single-user, local-first whiteboard studio. It opens on a hand-drawn architecture sample, keeps boards in `localStorage`, and exports PNG, SVG, or `.excalidraw` files. No backend and no API keys.

## Run

```bash
cd apps/excalidraw-sketchpad && bun install && bun run dev
```

Then open the URL Vite prints (default `http://127.0.0.1:5173`).

## Build

```bash
cd apps/excalidraw-sketchpad
bun run build
bun run preview
```

## What you can do

- Start from **Local-First Web App Architecture**, **Product Wireframe**, **Mind Map**, or a **Blank Board**
- Create, rename, duplicate, delete, and switch boards
- Draw with the Excalidraw canvas
- Export PNG, SVG, and `.excalidraw` JSON, or import a `.excalidraw` file

Fonts load from this app (`EXCALIDRAW_ASSET_PATH=/`) so diagrams keep their hand-drawn type without a CDN.
