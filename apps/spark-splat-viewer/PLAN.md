# Spark Splat Viewer — MVP Plan

## Goal

Ship a single-user browser demo that immediately renders rich 3D Gaussian splat scenes with Spark, and lets a visitor orbit, restyle, and drop in their own splat files.

## MVP scope

**In**
- One local viewer page: bundled procedural scenes plus drag-and-drop `.splat` / `.ply` / `.spz`.
- Orbit camera, fly-through, Hero / Top-Down / Close-Up presets, Auto-Orbit.
- Live controls: splat scale, opacity/exposure, wave/breathing animation, background theme.
- HUD: splat count and FPS.
- Zero API keys, zero backend.

**Out**
- Accounts, persistence, sharing, or multi-user sessions.
- Remote splat catalogs or hosted asset CDNs.
- Editing, training, or exporting splat scenes.
- Mobile-first layout polish beyond a usable desktop viewer.

## Vertical slices

1. **See a scene** — Vite app boots, Spark + Three.js create a WebGL2 canvas, a procedural splat scene is visible with no network fetch.
2. **Move the camera** — Orbit, fly-through, named presets, and Auto-Orbit all change the view smoothly.
3. **Tune the look** — Scale, opacity/exposure, animation, and background update the live render.
4. **Bring your own file** — Drop or pick a `.splat` / `.ply` / `.spz` and the viewer swaps to that scene.
5. **Read the HUD** — Splat count and FPS stay current while interacting.

## Stack

- **Vite + React + TypeScript** — Fast local demo with a typed UI shell.
- **Bun** — Install and scripts as specified for this repo’s demos.
- **shadcn/ui (minimalist preset)** — Compact controls that stay out of the canvas.
- **`@sparkjsdev/spark` + `three`** — World Labs’ WebGL2 Gaussian splat renderer on Three.js.
- **Procedural `SplatMesh` scenes** — Colorful 3D content with no remote URLs to break.

## Deferred

- Level-of-detail streaming for multi-million-splat captures.
- Spherical-harmonics lighting controls and depth-of-field.
- Screenshot/export of the current view.
- Keyboard fly-through tutorial overlay.
