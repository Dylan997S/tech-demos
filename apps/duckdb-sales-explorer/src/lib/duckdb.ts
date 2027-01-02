import * as duckdb from "@duckdb/duckdb-wasm"
import duckdbWasm from "@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url"
import duckdbWorker from "@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url"
import { normalizeCell } from "@/lib/format"
import { quoteIdent } from "@/lib/sql"
import type { QueryColumn, QueryResult, QueryRow, SchemaTable } from "@/lib/types"

type DuckDBClient = {
  db: duckdb.AsyncDuckDB
  conn: duckdb.AsyncDuckDBConnection
}

let clientPromise: Promise<DuckDBClient> | null = null

async function createClient(): Promise<DuckDBClient> {
  const worker = new Worker(duckdbWorker)
  const logger = new duckdb.ConsoleLogger(duckdb.LogLevel.WARNING)
  const db = new duckdb.AsyncDuckDB(logger, worker)
  await db.instantiate(duckdbWasm)
  await db.open({
    query: {
      castBigIntToDouble: true,
      castDecimalToDouble: true,
    },
  })
  const conn = await db.connect()
  return { db, conn }
}

export function getDuckDB(): Promise<DuckDBClient> {
  if (!clientPromise) {
    clientPromise = createClient()
  }
  return clientPromise
}

function arrowTableToResult(
  table: { schema: { fields: Array<{ name: string; type: unknown }> }; toArray: () => Array<Record<string, unknown>> },
  sql: string,
  elapsedMs: number,
): QueryResult {
  const columns: QueryColumn[] = table.schema.fields.map((field) => ({
    name: field.name,
    type: String(field.type),
  }))

  const rows: QueryRow[] = table.toArray().map((record) => {
    const json =
      typeof record.toJSON === "function"
        ? (record.toJSON() as Record<string, unknown>)
        : (record as Record<string, unknown>)
    const row: QueryRow = {}
    for (const column of columns) {
      row[column.name] = normalizeCell(json[column.name])
    }
    return row
  })

  return { columns, rows, elapsedMs, sql }
}

export async function runSql(sql: string): Promise<QueryResult> {
  const { conn } = await getDuckDB()
  const started = performance.now()
  const table = await conn.query(sql)
  const elapsedMs = Math.round((performance.now() - started) * 10) / 10
  return arrowTableToResult(table, sql, elapsedMs)
}

export async function registerCsvText(fileName: string, text: string, tableName: string) {
  const { db, conn } = await getDuckDB()
  await db.registerFileText(fileName, text)
  await conn.query(
    `CREATE OR REPLACE TABLE ${quoteIdent(tableName)} AS SELECT * FROM read_csv_auto(${quoteLiteral(fileName)})`,
  )
}

export async function registerParquetBuffer(fileName: string, buffer: Uint8Array, tableName: string) {
  const { db, conn } = await getDuckDB()
  await db.registerFileBuffer(fileName, buffer)
  await conn.query(
    `CREATE OR REPLACE TABLE ${quoteIdent(tableName)} AS SELECT * FROM read_parquet(${quoteLiteral(fileName)})`,
  )
}

export async function loadSampleOrders(): Promise<void> {
  const response = await fetch("/samples/fictional_orders.csv")
  if (!response.ok) {
    throw new Error(`Failed to load sample CSV (${response.status})`)
  }
  const text = await response.text()
  await registerCsvText("fictional_orders.csv", text, "orders")
}

export async function inspectSchema(): Promise<SchemaTable[]> {
  const tablesResult = await runSql(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'main'
      AND table_type = 'BASE TABLE'
    ORDER BY table_name
  `)

  const tables: SchemaTable[] = []
  for (const row of tablesResult.rows) {
    const name = String(row.table_name ?? "")
    if (!name) continue
    const columnsResult = await runSql(`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_schema = 'main'
        AND table_name = ${quoteLiteral(name)}
      ORDER BY ordinal_position
    `)
    const countResult = await runSql(`SELECT COUNT(*) AS n FROM ${quoteIdent(name)}`)
    tables.push({
      name,
      rowCount: Number(countResult.rows[0]?.n ?? 0),
      columns: columnsResult.rows.map((column) => ({
        name: String(column.column_name ?? ""),
        type: String(column.data_type ?? ""),
      })),
    })
  }
  return tables
}

function quoteLiteral(value: string): string {
  return `'${value.replaceAll("'", "''")}'`
}
