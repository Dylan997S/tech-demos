import { useEffect, useMemo, useRef, useState } from "react"
import {
  DownloadSimpleIcon,
  FloppyDiskIcon,
  PlayIcon,
  ArrowCounterClockwiseIcon,
  StopIcon,
  TrashIcon,
} from "@phosphor-icons/react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { TooltipProvider } from "@/components/ui/tooltip"
import { ordersCsv, DEFAULT_PRESET, PRESETS } from "@/presets"
import { PyodideRuntime } from "@/lib/runtime"
import { loadSnippets, saveSnippets } from "@/lib/snippets"
import type { RunResult, RuntimeStatus, SavedSnippet } from "@/lib/types"
import { cn } from "@/lib/utils"

function statusLabel(status: RuntimeStatus) {
  if (status === "booting") return "Booting"
  if (status === "running") return "Running"
  if (status === "error") return "Error"
  return "Ready"
}

function downloadFigure(base64: string, index: number) {
  const link = document.createElement("a")
  link.href = `data:image/png;base64,${base64}`
  link.download = `pyodide-lab-figure-${index + 1}.png`
  link.click()
}

export default function App() {
  const [code, setCode] = useState(DEFAULT_PRESET.code)
  const [activePreset, setActivePreset] = useState(DEFAULT_PRESET.id)
  const [status, setStatus] = useState<RuntimeStatus>("booting")
  const [statusDetail, setStatusDetail] = useState("Starting Python worker…")
  const [result, setResult] = useState<RunResult | null>(null)
  const [elapsedMs, setElapsedMs] = useState<number | null>(null)
  const [snippets, setSnippets] = useState<SavedSnippet[]>(() => loadSnippets())
  const [saveOpen, setSaveOpen] = useState(false)
  const [snippetName, setSnippetName] = useState("Untitled snippet")
  const runtimeRef = useRef<PyodideRuntime | null>(null)
  const codeRef = useRef(code)
  const statusRef = useRef(status)
  codeRef.current = code
  statusRef.current = status

  useEffect(() => {
    const runtime = new PyodideRuntime(ordersCsv, {
      onStatus: (next, detail) => {
        setStatus(next)
        if (detail) setStatusDetail(detail)
      },
      onProgress: (message) => setStatusDetail(message),
    })
    runtimeRef.current = runtime
    runtime.start()
    return () => runtime.dispose()
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        event.preventDefault()
        const runtime = runtimeRef.current
        if (!runtime || statusRef.current !== "ready") return
        void runtime.run(codeRef.current).then((next) => {
          setResult(next)
          setElapsedMs(next.elapsedMs)
        })
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  const busy = status === "booting" || status === "running"
  const canRun = status === "ready"

  async function runCode() {
    const runtime = runtimeRef.current
    if (!runtime || runtime.getStatus() !== "ready") return
    setResult(null)
    const next = await runtime.run(code)
    setResult(next)
    setElapsedMs(next.elapsedMs)
  }

  function stopRuntime() {
    runtimeRef.current?.stop()
    setStatusDetail("Restarting Python runtime…")
    setResult({
      stdout: "",
      stderr: "Execution stopped. Runtime is restarting.",
      figures: [],
      tables: [],
      elapsedMs: 0,
    })
  }

  function resetRuntime() {
    runtimeRef.current?.reset()
    setResult(null)
    setElapsedMs(null)
    setStatusDetail("Resetting Python runtime…")
  }

  function applyPreset(id: string) {
    const preset = PRESETS.find((item) => item.id === id)
    if (!preset) return
    setActivePreset(id)
    setCode(preset.code)
    setResult(null)
    setElapsedMs(null)
  }

  function persistSnippet() {
    const name = snippetName.trim() || "Untitled snippet"
    const next: SavedSnippet = {
      id: crypto.randomUUID(),
      name,
      code,
      updatedAt: Date.now(),
    }
    const updated = [next, ...snippets]
    setSnippets(updated)
    saveSnippets(updated)
    setSaveOpen(false)
  }

  function loadSnippet(snippet: SavedSnippet) {
    setActivePreset("")
    setCode(snippet.code)
    setResult(null)
    setElapsedMs(null)
  }

  function deleteSnippet(id: string) {
    const updated = snippets.filter((item) => item.id !== id)
    setSnippets(updated)
    saveSnippets(updated)
  }

  const lineCount = useMemo(() => code.split("\n").length, [code])

  return (
    <TooltipProvider>
      <div className="flex min-h-svh flex-col bg-background text-foreground">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
          <div>
            <p className="text-[11px] tracking-[0.18em] text-muted-foreground uppercase">
              In-browser Python
            </p>
            <h1 className="font-heading text-lg font-medium">Pyodide Lab</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={status === "ready" ? "default" : status === "error" ? "destructive" : "secondary"}
              data-testid="runtime-status"
              data-status={status}
            >
              {statusLabel(status)}
            </Badge>
            <span className="max-w-xs truncate text-xs text-muted-foreground" data-testid="runtime-detail">
              {statusDetail}
            </span>
            <Separator orientation="vertical" className="hidden h-6 sm:block" />
            <span className="text-xs tabular-nums text-muted-foreground" data-testid="execution-time">
              {elapsedMs === null ? "— ms" : `${elapsedMs} ms`}
            </span>
          </div>
        </header>

        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2">
          <Button data-testid="run-button" onClick={() => void runCode()} disabled={!canRun}>
            <PlayIcon data-icon="inline-start" />
            Run
          </Button>
          <Button
            data-testid="stop-button"
            variant="outline"
            onClick={stopRuntime}
            disabled={status !== "running" && status !== "booting"}
          >
            <StopIcon data-icon="inline-start" />
            Stop
          </Button>
          <Button data-testid="reset-button" variant="outline" onClick={resetRuntime}>
            <ArrowCounterClockwiseIcon data-icon="inline-start" />
            Reset Runtime
          </Button>
          <Button
            data-testid="save-snippet-button"
            variant="secondary"
            onClick={() => {
              setSnippetName("Untitled snippet")
              setSaveOpen(true)
            }}
          >
            <FloppyDiskIcon data-icon="inline-start" />
            Save snippet
          </Button>
          <span className="ml-auto text-[11px] text-muted-foreground">Cmd/Ctrl+Enter to run</span>
        </div>

        <main className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)_minmax(0,1fr)]">
          <aside className="border-b lg:border-r lg:border-b-0">
            <ScrollArea className="h-full max-h-[40vh] lg:max-h-none">
              <div className="flex flex-col gap-4 p-3">
                <section>
                  <h2 className="mb-2 text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
                    Presets
                  </h2>
                  <div className="flex flex-col gap-1">
                    {PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        data-testid={`preset-${preset.id}`}
                        onClick={() => applyPreset(preset.id)}
                        className={cn(
                          "border px-2.5 py-2 text-left transition-colors",
                          activePreset === preset.id
                            ? "border-foreground bg-muted"
                            : "border-transparent hover:bg-muted/70",
                        )}
                      >
                        <div className="text-xs font-medium">{preset.title}</div>
                        <div className="mt-1 text-[11px] leading-4 text-muted-foreground">
                          {preset.summary}
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
                <section>
                  <h2 className="mb-2 text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
                    Saved snippets
                  </h2>
                  {snippets.length === 0 ? (
                    <p className="text-[11px] text-muted-foreground">No saved snippets yet.</p>
                  ) : (
                    <div className="flex flex-col gap-1" data-testid="saved-snippets">
                      {snippets.map((snippet) => (
                        <div key={snippet.id} className="flex items-start gap-1 border px-2 py-1.5">
                          <button
                            type="button"
                            className="min-w-0 flex-1 text-left text-xs"
                            onClick={() => loadSnippet(snippet)}
                          >
                            {snippet.name}
                          </button>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Delete ${snippet.name}`}
                            onClick={() => deleteSnippet(snippet.id)}
                          >
                            <TrashIcon />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </ScrollArea>
          </aside>

          <section className="flex min-h-[320px] flex-col border-b lg:border-r lg:border-b-0">
            <div className="flex items-center justify-between border-b px-3 py-2">
              <h2 className="text-xs font-medium">Editor</h2>
              <span className="text-[11px] text-muted-foreground">{lineCount} lines</span>
            </div>
            <Textarea
              data-testid="code-editor"
              value={code}
              spellCheck={false}
              onChange={(event) => {
                setCode(event.target.value)
                setActivePreset("")
              }}
              onKeyDown={(event) => {
                if (event.key === "Tab") {
                  event.preventDefault()
                  const target = event.currentTarget
                  const start = target.selectionStart
                  const end = target.selectionEnd
                  const next = `${code.slice(0, start)}    ${code.slice(end)}`
                  setCode(next)
                  requestAnimationFrame(() => {
                    target.selectionStart = target.selectionEnd = start + 4
                  })
                }
              }}
              className="min-h-[320px] flex-1 resize-none rounded-none border-0 bg-muted/20 font-mono text-[12px] leading-5 focus-visible:ring-0"
            />
          </section>

          <section className="flex min-h-[320px] flex-col">
            <div className="flex items-center justify-between border-b px-3 py-2">
              <h2 className="text-xs font-medium">Output</h2>
              {busy ? <span className="text-[11px] text-muted-foreground">Working…</span> : null}
            </div>
            <ScrollArea className="flex-1">
              <div className="flex flex-col gap-4 p-3" data-testid="output-pane">
                {!result ? (
                  <p className="text-xs text-muted-foreground">
                    Run a preset or your own Python. Charts and tables appear here.
                  </p>
                ) : null}

                {result?.stdout ? (
                  <div>
                    <h3 className="mb-1 text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
                      stdout
                    </h3>
                    <pre
                      data-testid="stdout-output"
                      className="overflow-x-auto whitespace-pre-wrap border bg-muted/30 p-2 text-[12px] leading-5"
                    >
                      {result.stdout}
                    </pre>
                  </div>
                ) : null}

                {result?.stderr ? (
                  <div>
                    <h3 className="mb-1 text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
                      stderr
                    </h3>
                    <pre
                      data-testid="stderr-output"
                      className="overflow-x-auto whitespace-pre-wrap border border-destructive/30 bg-destructive/5 p-2 text-[12px] leading-5 text-destructive"
                    >
                      {result.stderr}
                    </pre>
                  </div>
                ) : null}

                {result?.tables.map((table) => (
                  <div key={table.title} data-testid="output-table">
                    <h3 className="mb-1 text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
                      {table.title}
                    </h3>
                    <div className="overflow-x-auto border">
                      <table className="w-full border-collapse text-left text-[12px]">
                        <thead className="bg-muted/50">
                          <tr>
                            {table.columns.map((column) => (
                              <th key={column} className="border-b px-2 py-1 font-medium">
                                {column}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {table.rows.map((row, rowIndex) => (
                            <tr key={`${table.title}-${rowIndex}`} className="odd:bg-muted/20">
                              {row.map((cell, cellIndex) => (
                                <td key={`${rowIndex}-${cellIndex}`} className="border-b px-2 py-1">
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}

                {result?.figures.map((figure, index) => (
                  <div key={`figure-${index}`} className="border p-2" data-testid="chart-figure">
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
                        Matplotlib figure {index + 1}
                      </h3>
                      <Button
                        variant="outline"
                        size="sm"
                        data-testid="download-figure"
                        onClick={() => downloadFigure(figure, index)}
                      >
                        <DownloadSimpleIcon data-icon="inline-start" />
                        Download PNG
                      </Button>
                    </div>
                    <img
                      data-testid="chart-image"
                      alt={`Matplotlib figure ${index + 1}`}
                      src={`data:image/png;base64,${figure}`}
                      className="max-w-full bg-white"
                    />
                  </div>
                ))}
              </div>
            </ScrollArea>
          </section>
        </main>
      </div>

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save snippet</DialogTitle>
            <DialogDescription>
              Stored locally in this browser. Nothing is uploaded.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="snippet-name">Name</Label>
            <Input
              id="snippet-name"
              data-testid="snippet-name-input"
              value={snippetName}
              onChange={(event) => setSnippetName(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSaveOpen(false)}>
              Cancel
            </Button>
            <Button data-testid="confirm-save-snippet" onClick={persistSnippet}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  )
}
