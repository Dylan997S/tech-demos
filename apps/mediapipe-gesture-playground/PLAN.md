# MediaPipe Gesture Playground — MVP Plan

**Goal:** A single-user, in-browser playground that tracks 21 hand landmarks and recognizes gestures with MediaPipe WASM so visitors can drive a particle field and air-draw on an HTML5 canvas, with or without a webcam.

## Scope

**In (single-user MVP)**
- Webcam live tracking via `@mediapipe/tasks-vision` GestureRecognizer (local WASM + bundled model, no API keys, no backend).
- Gestures: Open Palm, Closed Fist, Victory, Thumbs Up, Pointing Up.
- Two canvas modes: Particle Field (attract / repel / explode) and Air Drawing (index pinch to stroke, open palm to clear).
- Live HUD: gesture name, confidence, FPS, landmark skeleton overlay toggle.
- No-webcam demo: bundled sample hand images + short sample clip in `public/samples/`, plus a simulated hand cursor fallback.

**Out**
- Accounts, persistence, multiplayer, mobile-native apps.
- Custom gesture training or model fine-tuning.
- Server-side inference, analytics, or cloud storage of camera frames.

## Vertical slices

1. **Scaffold** — Vite + React + TypeScript, bunfig, shadcn/ui shell.
2. **Local MediaPipe** — self-hosted WASM + `gesture_recognizer.task`; detect landmarks/gestures on a still image.
3. **Live inputs** — webcam, sample image/clip, and simulated hand cursor feeding one tracker loop.
4. **Canvas play** — Particle Field + Air Drawing driven by landmarks and gestures.
5. **HUD + polish** — gesture/confidence/FPS, skeleton toggle, mode switching, README.

## Stack

| Choice | Rationale |
| --- | --- |
| Vite + React + TypeScript | Fast local demo with typed UI state. |
| Bun | Matches the requested install/dev workflow. |
| `@mediapipe/tasks-vision` | On-device GestureRecognizer + 21 landmarks via WASM. |
| HTML5 Canvas | Immediate particle and stroke rendering without a 3D engine. |
| shadcn/ui (Nova, neutral) | Minimal controls for mode, input source, and HUD toggles. |
| Tailwind CSS v4 | Utility styling aligned with shadcn. |

## Deferred

- Two-hand interactions and custom gesture vocabularies.
- Recording/export of drawings.
- WebGPU delegate tuning and worker offload.
- Accessibility remapping beyond keyboard/mouse fallbacks.
