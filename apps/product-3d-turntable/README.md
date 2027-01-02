# 3D Product Turntable Studio

A single-user browser studio for inspecting three procedural ceramic products and exporting a PNG snapshot or a 360° MP4 / GIF. Rendering and encoding run entirely in the client. There are no API keys and no backend.

## Run

```bash
cd apps/product-3d-turntable && bun install && bun run dev
```

Then open the local Vite URL shown in the terminal.

## What you can do

- Switch among a glazed ceramic bead, a beaded bracelet, and a lathe-turned vase.
- Change material preset, base color, roughness, metalness, lighting, backdrop, and spin.
- Export a PNG of the current view.
- Export a 360° turntable clip. The first video export loads the single-threaded ffmpeg.wasm encoder, then shows progress, preview, and downloads.

## Scripts

- `bun run dev` — start the studio
- `bun run build` — typecheck and produce a static build
- `bun run preview` — preview the production build
