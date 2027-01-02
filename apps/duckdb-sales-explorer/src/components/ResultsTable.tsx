import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { compareCells, formatCell } from "@/lib/format"
import type { QueryResult } from "@/lib/types"

const PAGE_SIZE = 25

type ResultsTableProps = {
  result: QueryResult
}

export function ResultsTable({ result }: ResultsTableProps) {
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc")
  const [page, setPage] = useState(0)

  const sortedRows = useMemo(() => {
    if (!sortKey) return result.rows
    const copy = [...result.rows]
    copy.sort((left, right) => {
      const compared = compareCells(left[sortKey] ?? null, right[sortKey] ?? null)
      return sortDir === "asc" ? compared : -compared
    })
    return copy
  }, [result.rows, sortDir, sortKey])

  const pageCount = Math.max(1, Math.ceil(sortedRows.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount - 1)
  const pageRows = sortedRows.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE)

  function toggleSort(column: string) {
    if (sortKey === column) {
      setSortDir((current) => (current === "asc" ? "desc" : "asc"))
    } else {
      setSortKey(column)
      setSortDir("asc")
    }
    setPage(0)
  }

  return (
    <div data-testid="results-table" className="space-y-3">
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              {result.columns.map((column) => (
                <TableHead key={column.name}>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 font-medium"
                    onClick={() => toggleSort(column.name)}
                  >
                    {column.name}
                    {sortKey === column.name ? (sortDir === "asc" ? " ↑" : " ↓") : ""}
                  </button>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={Math.max(result.columns.length, 1)} className="text-muted-foreground">
                  Query returned no rows.
                </TableCell>
              </TableRow>
            ) : (
              pageRows.map((row, index) => (
                <TableRow key={`${safePage}-${index}`}>
                  {result.columns.map((column) => (
                    <TableCell key={column.name} className="font-mono text-xs">
                      {formatCell(row[column.name] ?? null)}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>
          {sortedRows.length.toLocaleString()} rows · page {safePage + 1} of {pageCount}
        </span>
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={safePage === 0}
            onClick={() => setPage((current) => Math.max(0, current - 1))}
          >
            Previous
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={safePage >= pageCount - 1}
            onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
