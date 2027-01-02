import { useState } from "react"
import { Play, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import type { SqlResultSet } from "@/lib/types"

const SAMPLE_QUERIES = [
  {
    label: "List products",
    sql: "SELECT sku, name, stock, reorder_threshold, unit_price FROM products ORDER BY name;",
  },
  {
    label: "Low stock",
    sql: "SELECT sku, name, stock, reorder_threshold FROM products WHERE stock <= reorder_threshold ORDER BY stock;",
  },
  {
    label: "Value by category",
    sql: "SELECT category, COUNT(*) AS skus, SUM(stock) AS units, ROUND(SUM(stock * unit_price)::numeric, 2) AS inventory_value FROM products GROUP BY category ORDER BY inventory_value DESC;",
  },
  {
    label: "Explain lookup",
    sql: "EXPLAIN SELECT * FROM products WHERE sku = 'WIRE-CU-22GA';",
  },
]

type SqlConsoleProps = {
  onRun: (sql: string) => Promise<SqlResultSet[]>
  onReset: () => Promise<void>
}

function cellText(value: unknown): string {
  if (value == null) return "NULL"
  if (typeof value === "object") return JSON.stringify(value)
  return String(value)
}

export function SqlConsole({ onRun, onReset }: SqlConsoleProps) {
  const [sql, setSql] = useState(SAMPLE_QUERIES[0].sql)
  const [results, setResults] = useState<SqlResultSet[]>([])
  const [error, setError] = useState<string | null>(null)
  const [running, setRunning] = useState(false)
  const [resetting, setResetting] = useState(false)

  async function handleRun() {
    setRunning(true)
    setError(null)
    try {
      const next = await onRun(sql)
      setResults(next)
    } catch (err) {
      setResults([])
      setError(err instanceof Error ? err.message : "Query failed.")
    } finally {
      setRunning(false)
    }
  }

  async function handleReset() {
    setResetting(true)
    setError(null)
    try {
      await onReset()
      setResults([])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed.")
    } finally {
      setResetting(false)
    }
  }

  const last = results.at(-1)

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2">
        {SAMPLE_QUERIES.map((sample) => (
          <Button
            key={sample.label}
            type="button"
            size="sm"
            variant="outline"
            data-testid={`sample-query-${sample.label.toLowerCase().replaceAll(" ", "-")}`}
            onClick={() => setSql(sample.sql)}
          >
            {sample.label}
          </Button>
        ))}
      </div>
      <Textarea
        data-testid="sql-input"
        className="min-h-36 font-mono text-sm"
        value={sql}
        onChange={(event) => setSql(event.target.value)}
        spellCheck={false}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="button" data-testid="sql-run" onClick={handleRun} disabled={running}>
          <Play />
          {running ? "Running…" : "Run SQL"}
        </Button>
        <Button
          type="button"
          variant="outline"
          data-testid="reset-seed"
          onClick={handleReset}
          disabled={resetting}
        >
          <RotateCcw />
          {resetting ? "Resetting…" : "Reset sample data"}
        </Button>
      </div>
      {error ? (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" data-testid="sql-error">
          {error}
        </p>
      ) : null}
      {last ? (
        <div className="grid gap-2" data-testid="sql-results">
          <p className="text-xs text-muted-foreground">
            {last.rows.length} row{last.rows.length === 1 ? "" : "s"}
            {typeof last.affectedRows === "number" ? ` · ${last.affectedRows} affected` : ""}
          </p>
          <div className="overflow-hidden rounded-xl ring-1 ring-foreground/10">
            <Table>
              <TableHeader>
                <TableRow>
                  {last.fields.map((field) => (
                    <TableHead key={field}>{field}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {last.rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={Math.max(last.fields.length, 1)} className="text-muted-foreground">
                      Query returned no rows.
                    </TableCell>
                  </TableRow>
                ) : (
                  last.rows.map((row, index) => (
                    <TableRow key={index}>
                      {last.fields.map((field) => (
                        <TableCell key={field} className="font-mono text-xs">
                          {cellText(row[field])}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      ) : null}
    </div>
  )
}
