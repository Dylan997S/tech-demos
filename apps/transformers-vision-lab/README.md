# Transformers Vision Lab

A single-user browser demo of local vision models. Drop in a photo or pick a bundled sample, then run object detection, depth estimation, or foreground extraction with Transformers.js. No API keys and no backend.

## Run

```bash
cd apps/transformers-vision-lab && bun install && bun run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`).

## What it does

- **Object detection** (`Xenova/detr-resnet-50`): bounding boxes, a confidence slider, and a label list.
- **Depth estimation** (`onnx-community/depth-anything-v2-small`): side-by-side depth map plus a reveal slider.
- **Foreground extraction** (`onnx-community/ormbg-ONNX`): transparent cutout overlay and PNG download.

The first run of each task downloads model weights from Hugging Face and caches them in the browser. Use **Settings → Use hf-mirror.com** if the default Hub host is unreachable.

WebGPU is used when the browser exposes it; otherwise inference falls back to WASM.

## Build

```bash
cd apps/transformers-vision-lab && bun install && bun run build
```
