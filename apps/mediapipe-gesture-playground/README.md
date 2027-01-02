# MediaPipe Gesture Playground

Self-contained browser demo: real-time hand tracking and gesture recognition with MediaPipe Tasks Vision (WASM), driving a particle field and air-drawing canvas. No API keys and no backend.

## Run

```bash
cd apps/mediapipe-gesture-playground && bun install && bun run dev
```

Then open the URL Vite prints (default `http://127.0.0.1:5173`).

```bash
bun run build
bun run preview
```

## What you can do

- **Webcam** — live 21-landmark tracking and canned gestures (Open Palm, Closed Fist, Victory, Thumbs Up, Pointing Up).
- **Sample image / sample clip** — bundled photos and a short gesture loop in `public/samples/` so the demo works without a camera.
- **Simulated hand** — pointer-driven fallback: move to steer, hold click to pinch.
- **Particle Field** — Open Palm attracts, Closed Fist repels, Victory explodes, Thumbs Up orbits, Pointing Up pulls particles to the index tip.
- **Air Drawing** — pinch thumb + index to draw; Open Palm clears.
- **HUD** — gesture, confidence, FPS, landmark count, and a skeleton overlay toggle.

MediaPipe WASM is copied from `node_modules` into `public/mediapipe/wasm` on `dev`/`build`. The gesture model lives at `public/models/gesture_recognizer.task`. Tracking needs a browser with WebGL. Inference uses the CPU delegate by default, with a GPU fallback if CPU graph setup fails.

## Sample credits

- `victory.jpg`, `thumbs_up.jpg`, `pointing_up.jpg`, `thumbs_down.jpg` — MediaPipe / Pixabay sample images used by the official Gesture Recognizer examples.
- `open_palm.jpg` — Pexels photo 3872334 (Andrea Piacquadio).
- `closed_fist.jpg` — Pexels photo 7298869 (Kindel Media).
- `gesture-loop.mp4` — synthesized from the still samples above.
