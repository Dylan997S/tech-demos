# Product Background Remover

A single-user browser demo that removes product-photo backgrounds locally, composites studio backdrops, and exports PNGs. Images stay on the device. There is no backend and no API key.

## Run

```bash
cd apps/product-bg-remover && bun install && bun run dev
```

Then open the local Vite URL. Three sample craft photos are bundled, so the first screen is usable immediately.

## What it does

- Loads ceramic bead, ceramic bowl, and linen spool samples
- Accepts drag-and-drop or file-picker uploads, one image or a batch
- Removes backgrounds in the browser with `@imgly/background-removal`
- Shows download/inference progress, a before/after slider, and backdrop controls
- Exports the current composited PNG or downloads every processed image

Backdrops: transparent checkerboard, pure white `#FFFFFF`, studio soft gradients, or a custom solid color. Padding and drop shadow are optional.

## License

Background removal uses [`@imgly/background-removal`](https://github.com/imgly/background-removal-js), which is licensed under **AGPL-3.0**. Inference runs on-device. The first run downloads IMG.LY’s public model and WASM files, then the browser caches them. See `PLAN.md` for MVP scope.

## Scripts

- `bun run dev` — start the Vite dev server
- `bun run build` — typecheck and produce a production build
- `bun run preview` — preview the production build
