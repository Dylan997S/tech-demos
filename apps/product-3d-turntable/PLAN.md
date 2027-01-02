# 3D Product Turntable Studio — MVP Plan

## Goal

Give a single user a browser studio to inspect three procedural ceramic products on a lit turntable and export a still or a 360° clip without leaving the page.

## MVP scope

**In**

- One local session, no accounts, no persistence beyond the current tab.
- Three procedural models: glazed ceramic bead, beaded bracelet, minimalist ceramic vase.
- Live studio controls: material preset, base color, roughness, metalness, lighting preset, backdrop color, spin speed, pause.
- One-click PNG snapshot and one-click 360° MP4 / GIF export with progress, preview, and download.
- Client-only rendering and encoding. No API keys, no backend.

**Out**

- Custom model upload, GLB import, or a model marketplace.
- Multi-user review, comments, or saved projects.
- Server-side rendering, cloud encoding, or CDN-hosted assets required at runtime.
- Physics, AR, or product configurators beyond the three built-in pieces.

## Vertical slices

1. **Studio viewport** — A running Three.js canvas with orbit, backdrop, and a spinning product so the scene is immediately usable.
2. **Procedural catalog** — Switch among bead, bracelet, and vase; each mesh is generated in code and reads as a finished studio object.
3. **Look controls** — Material, color, roughness, metalness, lighting, backdrop, and spin update the live scene without a reload.
4. **Still export** — Capture a high-resolution PNG of the current frame and download it.
5. **Turntable video** — Capture one full rotation, encode MP4 and GIF in the browser with single-threaded ffmpeg.wasm, show progress, then preview and download.

## Stack

| Choice | Rationale |
| --- | --- |
| Vite + React + TypeScript | Fast local studio shell with typed UI state and a simple static build. |
| Bun | Install and scripts for this app, with `minimumReleaseAge` pinned in `bunfig.toml`. |
| shadcn/ui (Lyra) | Sharp, compact controls that fit a tool UI without custom component work. |
| three + `@react-three/fiber` + `@react-three/drei` | Declarative scene graph, materials, lighting, and orbit controls. |
| `@ffmpeg/ffmpeg` + `@ffmpeg/util` + single-threaded `@ffmpeg/core` | In-browser MP4/GIF encode with no Cross-Origin-Opener-Policy or SharedArrayBuffer headers. |

## Deferred

- User-uploaded meshes and HDRI files.
- Saved looks, shareable URLs, and batch export.
- Higher-resolution offline renders and transparent PNG/WebM.
- Mobile-first layout polish beyond a usable stacked studio.
