# Transformers Vision Lab — MVP Plan

## Goal
Ship a single-page browser lab where one person can drop in a photo and run three real local vision models (detect, depth, foreground) with zero API keys and zero backend.

## MVP scope (single user)
- Load immediately from 3–4 bundled sample images, or upload / drag-and-drop any local image.
- Switch among object detection, depth estimation, and foreground extraction; each task shows a clear visual result.
- Object detection: interactive bounding boxes, confidence threshold slider, and a label list.
- Depth: original image beside a depth map, plus a slider that reveals one over the other.
- Foreground extraction: overlay the cutout and download a transparent PNG.
- Show model download / initialization progress, and let the user point Hugging Face downloads at `hf-mirror.com`.

## Explicit outs
- Accounts, multi-user state, server inference, API keys, analytics.
- Training, fine-tuning, webcam / video, batch jobs, and model marketplace browsing.
- Pixel-perfect mobile layout beyond a usable stacked view.

## Vertical slices
1. **Shell + samples** — Vite React app loads, sample gallery and upload work, a selected image is visible.
2. **Detection** — `Xenova/detr-resnet-50` downloads with a progress bar, boxes and labels render, threshold filters results.
3. **Depth** — `onnx-community/depth-anything-v2-small` produces a side-by-side / slider depth map.
4. **Foreground** — `onnx-community/ormbg-ONNX` overlays the subject and exports a PNG.
5. **Resilience** — WebGPU with WASM fallback, HF mirror toggle, error states, README run path.

## Stack
- **Vite + React + TypeScript** — fast local SPA with no server.
- **Bun** — install and scripts as specified for this demo.
- **Tailwind CSS + shadcn/ui (minimalist preset)** — compact, accessible controls without custom design-system work.
- **`@huggingface/transformers` (Transformers.js)** — official in-browser pipelines over ONNX Runtime Web.
- **WebGPU, WASM fallback** — GPU when available; CPU WASM everywhere else, including headless Chrome.

## Deferred
- Webcam capture, video frames, and multi-image batches.
- Extra tasks (classification, OCR, captioning) and user-selectable model IDs.
- Offline model bundling (weights stay on first-run download + browser cache).
- Persistent history of past runs.
