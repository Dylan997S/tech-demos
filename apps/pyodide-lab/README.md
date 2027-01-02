# Pyodide Lab

In-browser Python lab that runs real CPython via Pyodide/WebAssembly in a Web Worker. No API keys, no backend, and only fictional sample data.

## Run

```bash
cd apps/pyodide-lab && bun install && bun run dev
```

Then open the local Vite URL. The first load downloads the Pyodide runtime plus NumPy, Pandas, and Matplotlib.

## What you can do

- Edit Python and run with **Run** or `Cmd/Ctrl+Enter`
- **Stop** or **Reset Runtime** to terminate a runaway worker and boot a fresh interpreter
- Try four presets: fictional orders analytics with a Matplotlib chart, Monte Carlo π, CSV/JSON cleaning, and algorithm traces
- Read stdout/stderr, formatted tables, and inline Matplotlib PNGs with one-click download
- Save custom snippets in `localStorage`

## Notes

- Scientific packages load from the Pyodide CDN on first use.
- **Stop** cannot interrupt Python mid-instruction without killing the worker, so Stop/Reset restarts the runtime.
