# Pyodide Lab — MVP Plan

## Goal
Ship a single-user, in-browser Python lab that runs real CPython (Pyodide/WASM) in a Web Worker so a visitor can edit, run, chart, and save snippets with zero backend, API keys, or customer data.

## MVP scope
- Interactive editor with Run (`Cmd/Ctrl+Enter`), Stop, Reset Runtime, and execution timing in milliseconds.
- Four built-in runnable presets: fictional orders analytics + Matplotlib chart, Monte Carlo Pi (NumPy scatter), JSON/CSV cleaner, algorithm visualizer.
- Output pane for stdout/stderr, formatted tables, and inline Matplotlib PNG figures with one-click download.
- Save/load custom snippets in `localStorage`.
- Fictional bundled datasets only.

## Explicit outs
- Multi-user accounts, sharing, or a server-side notebook.
- Arbitrary pip installs from the public internet beyond Pyodide’s bundled scientific stack.
- File uploads of real customer data, collaborative editing, or persistent cloud storage.
- Debugger, breakpoints, package manager UI, or mobile-first layout polish.

## Vertical slices
1. **Runtime boots**: Worker loads Pyodide + NumPy/Pandas/Matplotlib; UI stays responsive and shows ready/error status.
2. **Run a snippet**: Editor executes Python, captures stdout/stderr, reports elapsed ms, and Stop terminates a runaway worker.
3. **See results**: Tables render from structured output; Matplotlib figures appear as inline PNGs with download.
4. **Start from presets**: Each of the four presets runs end-to-end without extra setup.
5. **Keep work**: Custom snippets persist in `localStorage` across reloads.

## Stack
- **Vite + React + TypeScript**: Fast local dev and a static SPA with no server.
- **Bun**: Install/run toolchain required by the demo README.
- **shadcn/ui (minimalist preset)**: Accessible buttons, dialogs, and layout primitives without a custom design system.
- **Pyodide in a module Web Worker**: Real Python/WASM off the UI thread; Stop = terminate + respawn the worker.
- **Tailwind CSS**: Utility styling that shadcn already expects.
- **localStorage**: Snippet persistence with no backend.

## Deferred
- Micropip UI for extra packages, notebook cells, dark/light theme toggle, shareable URLs, and offline-cached WASM bundles.
