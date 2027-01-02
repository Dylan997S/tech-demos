# PGlite Inventory Notebook — MVP Plan

## Goal

Give a single user a local-first inventory and wholesale-contact notebook that runs real PostgreSQL in the browser, persists across refreshes, and can be inspected with live SQL.

## MVP scope

- One browser profile, one IndexedDB database (`idb://pglite-inventory`)
- Fictional craft/bead SKUs and wholesale contacts only
- Product and contact CRUD, search, low-stock filter, quick stock +/- 
- Live SQL console against the same PGlite instance
- JSON export/import and reset-to-seed
- Zero API keys, zero backend, zero real personal or customer data

## Explicit outs

- Multi-user auth, sync, or a hosted Postgres
- Orders, invoices, payments, or barcode scanning
- Real customer PII or production catalog data
- Multi-tab shared workers (single-tab exclusive PGlite connection)

## Vertical slices

1. Boot PGlite, create tables, seed sample rows, and show them after reload
2. Search/filter inventory and adjust stock with persisted Postgres writes
3. Add, edit, and delete products and contacts from the UI
4. Run `SELECT` / `EXPLAIN` / aggregations in the SQL console and reset seed
5. Export the notebook to JSON and restore it from a file

## Stack

- **Vite + React + TypeScript** — fast local demo with a typed UI
- **Bun** — install and scripts, with `minimumReleaseAge` supply-chain delay
- **@electric-sql/pglite** — real PostgreSQL in WebAssembly, persisted to IndexedDB
- **shadcn/ui + Tailwind** — compact, accessible controls without a custom design system
- **Playwright (verification only)** — headless exercise of seed, CRUD, persistence, SQL, and export

## Deferred

- Multi-tab `PGliteWorker` sharing
- Stock-movement history UI and CSV import
- Offline installable PWA packaging
- Charts over inventory value and reorder forecasts
