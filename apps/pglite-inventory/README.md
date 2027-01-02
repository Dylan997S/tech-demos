# PGlite Inventory Notebook

A single-user, local-first inventory and wholesale-contact notebook. PostgreSQL runs in the browser through [PGlite](https://pglite.dev/) and persists to IndexedDB (`idb://pglite-inventory`). No API keys, backend, or real customer data.

## Run

```bash
cd apps/pglite-inventory && bun install && bun run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`).

## What you can do

- Browse 15 fictional craft/bead SKUs and 8 sample wholesale contacts
- Search, filter by category or low stock, and adjust stock with + / −
- Add, edit, and delete products and contacts
- Open **Live SQL Console** to run `SELECT`, `EXPLAIN`, and aggregations against the live local database
- Export or import a JSON backup, or reset to the sample seed

Edits survive a page refresh because PGlite writes the Postgres data directory into IndexedDB.
