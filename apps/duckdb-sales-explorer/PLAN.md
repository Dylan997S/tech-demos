# DuckDB Sales Explorer — MVP Plan

## Goal

Ship a single-user, in-browser sales analytics demo that loads a fictional orders dataset into DuckDB-Wasm and lets someone inspect schema, run SQL, and see tables plus charts with no backend.

## MVP scope (single user)

- Preload `public/samples/fictional_orders.csv` (~500 fictional e-commerce orders).
- Drag-and-drop local CSV or Parquet files and register them as queryable tables.
- Schema inspector: tables, columns, types, row counts.
- SQL editor with 5–6 one-click example queries, Cmd/Ctrl+Enter, and execution time in ms.
- Results as a sortable, paginated table and auto-suggested bar/line charts.
- One-click CSV export of the current query result.
- Fully client-side: DuckDB-Wasm `eh` (non-threaded) bundle, Vite-bundled worker/WASM, no COOP/COEP, no API keys, no personal data.

## Explicit outs

- Multi-user auth, sharing, saved workspaces, or a server.
- Persistent storage beyond the current browser session.
- Real customer, payment, or PII data.
- Threaded DuckDB-Wasm / SharedArrayBuffer / COOP-COEP headers.
- Write-back, ETL pipelines, dashboards, or scheduled reports.
- Mobile-first layout polish beyond a usable desktop explorer.

## Vertical slices

1. **Boot the engine** — Vite app starts, DuckDB-Wasm `eh` instantiates, sample CSV registers as `orders`, schema sidebar shows columns and row count.
2. **Query loop** — User runs SQL (button, example, or Cmd/Ctrl+Enter), sees rows, column names, and elapsed ms; errors surface in the UI.
3. **Explore results** — Sort/paginate the table, auto-suggest a bar or line chart from result shape, export the result as CSV.
4. **Bring your own file** — Drop a CSV or Parquet file, see it appear in the schema sidebar, query it immediately.
5. **Demo-ready** — README run instructions, production build, live verification of sample load, preset/custom SQL, table, chart, and export.

## Stack

| Choice | Rationale |
| --- | --- |
| Vite + React + TypeScript | Fast local demo with a typed UI and first-class WASM/worker asset handling. |
| Bun | Matches the requested install/dev workflow (`bun install`, `bun run dev`). |
| `@duckdb/duckdb-wasm` (`eh`) | In-browser SQL over CSV/Parquet without a backend; `eh` avoids threads and COOP/COEP. |
| shadcn/ui (minimalist) | Accessible, restrained primitives for a dense analytics layout. |
| Recharts | Lightweight bar/line charts that map cleanly from query result columns. |
| Tailwind CSS | Utility styling that shadcn expects, without a custom design system. |

## Deferred

- Query history, saved queries, and local persistence.
- Multiple result visualizations (scatter, pie, stacked series).
- Column profiling, histograms, and null/distinct stats.
- Join builder / visual query UI.
- Parquet export and large-file streaming progress.
- Dark/light theme toggle and keyboard command palette.
