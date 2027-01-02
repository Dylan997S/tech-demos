# OCR Document Scanner — MVP Plan

## Goal

Let a single user drop, paste, or pick a document image and get editable, exportable OCR text with bounding boxes, entirely in the browser.

## MVP scope

**In**

- One local user, no accounts.
- Image input: bundled samples, file picker, drag-and-drop, clipboard paste.
- Language: English (`eng`), Simplified Chinese (`chi_sim`), Combined (`eng+chi_sim`).
- On-device Tesseract.js WASM OCR with progress and confidence.
- Toggleable, clickable word/line boxes synced to the extracted text.
- Editable text pane; Copy, Download `.txt`, Download `.json` (text, confidence, boxes).
- Recent scans in `localStorage`.

**Out**

- Backend, API keys, cloud OCR, accounts, sharing.
- PDF, camera capture, batch queues, multi-page documents.
- Real personal or customer documents (samples are fictional).
- Handwriting, tables-as-structure, translation, redaction.

## Vertical slices

1. **Load a page** — sample, drop, or paste shows the image in the viewer.
2. **Read the page** — pick a language, run OCR, watch progress, see confidence and text.
3. **See the layout** — overlay boxes; click a box or a line to highlight both sides.
4. **Keep the result** — edit text, copy, download TXT/JSON, reopen a recent scan.

## Stack

- **Vite + React + TypeScript** — fast local demo with typed UI state.
- **Bun** — install and scripts for this app.
- **shadcn/ui (minimalist preset)** — small, consistent controls without a custom design system.
- **Tesseract.js** — LSTM OCR in WASM; worker, core, and traineddata served from this origin.
- **localStorage** — recent scans stay on this machine with no server.

## Deferred

- PDF and camera input
- Deskew / contrast preprocessing controls
- Multi-page and batch OCR
- Search inside a scan history
- Export to searchable PDF
