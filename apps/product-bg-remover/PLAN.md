# Product Background Remover — MVP Plan

**Goal:** Let a single user drop product photos, remove backgrounds entirely in the browser, composite them onto studio backdrops, and export PNGs with no account, API key, or server.

## MVP scope (single user)

- Immediate use via three bundled sample product images
- Drag-and-drop (or file picker) for one image or a batch
- One-click local background removal with a visible progress indicator
- Before/after comparison slider
- Backdrop switcher: transparent checkerboard, pure white `#FFFFFF`, studio soft gradients, or a custom solid color, plus padding and drop-shadow toggles
- Export the current composited PNG, or download every processed image

## Explicit outs

- Accounts, multi-user, cloud storage, or a backend
- API keys or remote inference
- Real customer or personal photos
- Mask editing, batch ZIP packaging, print/CMYK export, and mobile-native apps

## Vertical slices

1. **Plan + scaffold** — Vite/React/TS app, install policy, shadcn/ui shell
2. **Load images** — samples on first paint, plus drag-and-drop / picker for uploads
3. **Remove locally** — `@imgly/background-removal` runs in-browser; progress covers model download and inference
4. **Compare and restyle** — before/after slider, backdrop, padding, and shadow
5. **Export** — single PNG and batch download of processed files
6. **Verify** — install, production build, live dev server, and a browser walkthrough of the sample flow

## Stack

| Choice | Rationale |
| --- | --- |
| Vite + React + TypeScript | Fast local demo with typed UI state and a static production build |
| Bun | Matches the requested install/dev workflow |
| shadcn/ui (minimalist preset) | Accessible primitives without a heavy design system |
| `@imgly/background-removal` | On-device ONNX/WASM matting; images never leave the browser |
| Canvas compositing | Backdrops, padding, and shadow stay client-side and export as PNG |

## License

`@imgly/background-removal` is licensed under **AGPL-3.0**. This demo uses it as a client-side library. Anyone who distributes a modified version of the library, or offers it as a network service, must comply with AGPL-3.0 (including source availability). IMG.LY also offers a commercial license.

## Deferred

- Self-hosted model/WASM assets (first run currently fetches IMG.LY’s public model files, then caches them)
- Manual mask touch-up
- ZIP export and filename templates
- Saved presets and session history
