# OCR Document Scanner

Self-contained browser demo that reads document images with Tesseract.js running locally via WebAssembly. No API keys, no backend, and no real personal or customer data.

## Run

```bash
cd apps/ocr-document-scanner && bun install && bun run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`).

## Use

1. Open the English invoice or Chinese receipt sample, or drop / paste your own image.
2. Choose English (`eng`), Simplified Chinese (`chi_sim`), or Combined (`eng+chi_sim`).
3. Watch the progress bar, then review confidence, bounding boxes, and extracted text.
4. Copy the text or download `.txt` / `.json`. Recent scans stay in `localStorage`.

Bundled samples are fictional. OCR models and WASM cores are served from this app.

## Build

```bash
bun run build
```
