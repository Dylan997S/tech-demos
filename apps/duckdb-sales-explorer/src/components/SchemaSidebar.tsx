import { Database, FileUp, Table2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import type { SchemaTable } from "@/lib/types"

type SchemaSidebarProps = {
  tables: SchemaTable[]
  selectedTable: string | null
  onSelectTable: (name: string) => void
  onBrowseFiles: () => void
  loading: boolean
}

export function SchemaSidebar({
  tables,
  selectedTable,
  onSelectTable,
  onBrowseFiles,
  loading,
}: SchemaSidebarProps) {
  return (
    <aside
      data-testid="schema-sidebar"
      className="flex h-full min-h-0 w-full flex-col border-r bg-sidebar text-sidebar-foreground md:w-72"
    >
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <div className="flex items-center gap-2">
          <Database className="size-4" />
          <h2 className="text-sm font-medium">Schema</h2>
        </div>
        <Badge variant="secondary">{tables.length} tables</Badge>
      </div>
      <Separator />
      <div className="px-3 py-3">
        <button
          type="button"
          data-testid="dropzone"
          onClick={onBrowseFiles}
          className="flex w-full flex-col items-start gap-1 rounded-lg border border-dashed border-border bg-background px-3 py-3 text-left transition-colors hover:bg-muted"
        >
          <span className="flex items-center gap-2 text-sm font-medium">
            <FileUp className="size-4" />
            Drop CSV or Parquet
          </span>
          <span className="text-xs text-muted-foreground">
            Registers a local file as a queryable table. Nothing is uploaded.
          </span>
        </button>
        <Button variant="outline" size="sm" className="mt-2 w-full" onClick={onBrowseFiles}>
          Browse files
        </Button>
      </div>
      <Separator />
      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-3 p-3">
          {loading ? (
            <p className="px-1 text-sm text-muted-foreground">Loading schema…</p>
          ) : tables.length === 0 ? (
            <p className="px-1 text-sm text-muted-foreground">No tables yet.</p>
          ) : (
            tables.map((table) => {
              const selected = table.name === selectedTable
              return (
                <div
                  key={table.name}
                  data-testid={`table-${table.name}`}
                  className={`rounded-lg border px-3 py-2 ${selected ? "border-primary/40 bg-background" : "border-transparent bg-background/60"}`}
                >
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-2 text-left"
                    onClick={() => onSelectTable(table.name)}
                  >
                    <span className="flex items-center gap-2 text-sm font-medium">
                      <Table2 className="size-3.5" />
                      {table.name}
                    </span>
                    <span data-testid={`row-count-${table.name}`} className="text-xs text-muted-foreground">
                      {table.rowCount.toLocaleString()} rows
                    </span>
                  </button>
                  <ul className="mt-2 space-y-1">
                    {table.columns.map((column) => (
                      <li
                        key={column.name}
                        className="flex items-center justify-between gap-2 text-xs text-muted-foreground"
                      >
                        <span className="truncate font-mono text-foreground">{column.name}</span>
                        <span className="shrink-0">{column.type}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })
          )}
        </div>
      </ScrollArea>
    </aside>
  )
}
