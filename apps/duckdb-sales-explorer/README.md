# DuckDB Sales Explorer

A single-user, in-browser sales analytics demo. DuckDB-Wasm loads a fictional e-commerce orders CSV, then you inspect schema, run SQL, chart results, and export CSV — with no backend and no API keys.

All sample rows are invented. Drop your own local CSV or Parquet files to query them as tables.

## Run

```bash
cd apps/duckdb-sales-explorer && bun install && bun run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`).

## What you can do

- Explore the preloaded `orders` table (`public/samples/fictional_orders.csv`, ~500 fictional rows).
- Drag and drop a local `.csv` or `.parquet` file to register it as a queryable table.
- Inspect tables, columns, types, and row counts in the schema sidebar.
- Run SQL with **Run** or **Cmd/Ctrl+Enter**, including the one-click example queries.
- Sort and paginate results, view an auto-suggested bar or line chart, and export the result as CSV.

The app uses the non-threaded DuckDB-Wasm `eh` bundle, so it does not need COOP/COEP headers.

## Build

```bash
cd apps/duckdb-sales-explorer && bun install && bun run build
```
