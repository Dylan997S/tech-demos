import { Play } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { EXAMPLE_QUERIES } from "@/lib/examples"

type QueryEditorProps = {
  sql: string
  running: boolean
  disabled: boolean
  elapsedMs: number | null
  onSqlChange: (sql: string) => void
  onRun: () => void
  onExample: (sql: string) => void
}

export function QueryEditor({
  sql,
  running,
  disabled,
  elapsedMs,
  onSqlChange,
  onRun,
  onExample,
}: QueryEditorProps) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {EXAMPLE_QUERIES.map((example) => (
          <Button
            key={example.id}
            type="button"
            size="sm"
            variant="outline"
            data-testid={`example-query-${example.id}`}
            disabled={disabled}
            onClick={() => onExample(example.sql)}
          >
            {example.label}
          </Button>
        ))}
      </div>
      <Textarea
        data-testid="sql-editor"
        value={sql}
        spellCheck={false}
        disabled={disabled}
        onChange={(event) => onSqlChange(event.target.value)}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
            event.preventDefault()
            onRun()
          }
        }}
        className="min-h-40 font-mono text-[13px] leading-5"
        placeholder="Write SQL against the tables in the schema sidebar…"
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button data-testid="run-query" onClick={onRun} disabled={disabled || running || !sql.trim()}>
          <Play />
          {running ? "Running…" : "Run query"}
        </Button>
        <p className="text-xs text-muted-foreground">Cmd/Ctrl+Enter to execute</p>
        {elapsedMs != null ? (
          <p data-testid="execution-time" className="text-xs font-medium">
            {elapsedMs} ms
          </p>
        ) : null}
      </div>
    </section>
  )
}
