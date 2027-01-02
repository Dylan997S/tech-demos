import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Download } from "lucide-react"
import { QueryEditor } from "@/components/QueryEditor"
import { ResultsChart } from "@/components/ResultsChart"
import { ResultsTable } from "@/components/ResultsTable"
import { SchemaSidebar } from "@/components/SchemaSidebar"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { downloadCsv, resultToCsv } from "@/lib/csv"
import {
  inspectSchema,
  loadSampleOrders,
  registerCsvText,
  registerParquetBuffer,
  runSql,
} from "@/lib/duckdb"
import { EXAMPLE_QUERIES } from "@/lib/examples"
import { fileKind, tableNameFromFile } from "@/lib/sql"
import type { QueryResult, SchemaTable } from "@/lib/types"

export default function App() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [booting, setBooting] = useState(true)
  const [ready, setReady] = useState(false)
  const [bootError, setBootError] = useState<string | null>(null)
  const [tables, setTables] = useState<SchemaTable[]>([])
  const [selectedTable, setSelectedTable] = useState<string | null>("orders")
  const [sql, setSql] = useState(EXAMPLE_QUERIES[0]!.sql)
  const [running, setRunning] = useState(false)
  const [queryError, setQueryError] = useState<string | null>(null)
  const [result, setResult] = useState<QueryResult | null>(null)
  const [dragging, setDragging] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const refreshSchema = useCallback(async () => {
    const next = await inspectSchema()
    setTables(next)
    setSelectedTable((current) => current ?? next[0]?.name ?? null)
    return next
  }, [])

  const execute = useCallback(
    async (statement: string) => {
      const trimmed = statement.trim()
      if (!trimmed) return
      setRunning(true)
      setQueryError(null)
      try {
        const next = await runSql(trimmed)
        setResult(next)
        await refreshSchema()
      } catch (error) {
        setResult(null)
        setQueryError(error instanceof Error ? error.message : String(error))
      } finally {
        setRunning(false)
      }
    },
    [refreshSchema],
  )

  useEffect(() => {
    let cancelled = false
    async function boot() {
      try {
        await loadSampleOrders()
        if (cancelled) return
        await refreshSchema()
        if (cancelled) return
        setReady(true)
        await execute(EXAMPLE_QUERIES[0]!.sql)
      } catch (error) {
        if (!cancelled) {
          setBootError(error instanceof Error ? error.message : String(error))
        }
      } finally {
        if (!cancelled) setBooting(false)
      }
    }
    void boot()
    return () => {
      cancelled = true
    }
  }, [execute, refreshSchema])

  const ingestFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files)
      if (list.length === 0) return
      setQueryError(null)
      try {
        for (const file of list) {
          const kind = fileKind(file.name)
          if (!kind) {
            throw new Error(`Unsupported file type: ${file.name}. Drop a .csv or .parquet file.`)
          }
          const tableName = tableNameFromFile(file.name)
          if (kind === "csv") {
            await registerCsvText(file.name, await file.text(), tableName)
          } else {
            const buffer = new Uint8Array(await file.arrayBuffer())
            await registerParquetBuffer(file.name, buffer, tableName)
          }
          setSelectedTable(tableName)
          setNotice(`Registered ${file.name} as table ${tableName}.`)
          setSql(`SELECT * FROM "${tableName}" LIMIT 50;`)
        }
        await refreshSchema()
      } catch (error) {
        setQueryError(error instanceof Error ? error.message : String(error))
      }
    },
    [refreshSchema],
  )

  useEffect(() => {
    function onDragOver(event: DragEvent) {
      event.preventDefault()
      setDragging(true)
    }
    function onDragLeave(event: DragEvent) {
      if (event.relatedTarget == null) setDragging(false)
    }
    function onDrop(event: DragEvent) {
      event.preventDefault()
      setDragging(false)
      if (event.dataTransfer?.files) {
        void ingestFiles(event.dataTransfer.files)
      }
    }
    window.addEventListener("dragover", onDragOver)
    window.addEventListener("dragleave", onDragLeave)
    window.addEventListener("drop", onDrop)
    return () => {
      window.removeEventListener("dragover", onDragOver)
      window.removeEventListener("dragleave", onDragLeave)
      window.removeEventListener("drop", onDrop)
    }
  }, [ingestFiles])

  const elapsedMs = result?.elapsedMs ?? null
  const statusLabel = useMemo(() => {
    if (bootError) return "Engine error"
    if (booting) return "Starting DuckDB-Wasm…"
    if (ready) return "DuckDB-Wasm ready"
    return "Idle"
  }, [bootError, booting, ready])

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
        <div>
          <h1 className="text-base font-medium">DuckDB Sales Explorer</h1>
          <p data-testid="sample-banner" className="text-xs text-muted-foreground">
            Fictional e-commerce sample data. Queries run locally in DuckDB-Wasm — no backend, no API keys.
          </p>
        </div>
        <Badge data-testid="engine-status" variant={bootError ? "destructive" : "secondary"}>
          {statusLabel}
        </Badge>
      </header>

      {bootError ? (
        <div className="p-4">
          <Alert variant="destructive">
            <AlertTitle>Could not start the explorer</AlertTitle>
            <AlertDescription>{bootError}</AlertDescription>
          </Alert>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <SchemaSidebar
            tables={tables}
            selectedTable={selectedTable}
            loading={booting}
            onSelectTable={(name) => {
              setSelectedTable(name)
              setSql(`SELECT * FROM "${name}" LIMIT 50;`)
            }}
            onBrowseFiles={() => fileInputRef.current?.click()}
          />
          <main className="flex min-w-0 flex-1 flex-col gap-4 p-4">
            {notice ? (
              <Alert>
                <AlertTitle>File registered</AlertTitle>
                <AlertDescription>{notice}</AlertDescription>
              </Alert>
            ) : null}
            <QueryEditor
              sql={sql}
              running={running}
              disabled={!ready}
              elapsedMs={elapsedMs}
              onSqlChange={setSql}
              onRun={() => void execute(sql)}
              onExample={(nextSql) => {
                setSql(nextSql)
                void execute(nextSql)
              }}
            />
            {queryError ? (
              <Alert variant="destructive" data-testid="query-error">
                <AlertTitle>Query failed</AlertTitle>
                <AlertDescription>{queryError}</AlertDescription>
              </Alert>
            ) : null}
            {result ? (
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-muted-foreground">
                    {result.rows.length.toLocaleString()} result rows · {result.columns.length} columns
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    data-testid="export-csv"
                    onClick={() => downloadCsv("query-results.csv", resultToCsv(result))}
                  >
                    <Download />
                    Export CSV
                  </Button>
                </div>
                <ResultsChart result={result} />
                <ResultsTable key={`${result.sql}-${result.elapsedMs}`} result={result} />
              </section>
            ) : (
              <p className="text-sm text-muted-foreground">
                {booting ? "Loading the fictional orders dataset…" : "Run a query to see results."}
              </p>
            )}
          </main>
        </div>
      )}

      <input
        ref={fileInputRef}
        data-testid="file-input"
        type="file"
        accept=".csv,.parquet,.pq,text/csv"
        className="hidden"
        multiple
        onChange={(event) => {
          if (event.target.files) void ingestFiles(event.target.files)
          event.target.value = ""
        }}
      />

      {dragging ? (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-background/80 text-sm font-medium">
          Drop a CSV or Parquet file to query it
        </div>
      ) : null}
    </div>
  )
}
