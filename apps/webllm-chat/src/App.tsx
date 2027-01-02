import { useEffect, useMemo, useRef, useState } from "react"
import {
  Download,
  Eraser,
  LoaderCircle,
  Send,
  Square,
  Trash2,
  Cpu,
} from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { Textarea } from "@/components/ui/textarea"
import { useWebLlm } from "@/hooks/use-web-llm"
import { chatToMarkdown, downloadMarkdown } from "@/lib/markdown"
import { DEFAULT_MODEL_ID, MODEL_OPTIONS, resolveModelId } from "@/lib/models"
import { PROMPT_PRESETS } from "@/lib/presets"
import {
  clearHistory,
  loadHistory,
  saveHistory,
  type ChatMessage,
} from "@/lib/storage"

const SYSTEM_PROMPT =
  "You are a concise local copywriter. Use fictional details only. Reply in clear Markdown when it helps."

function newId() {
  return crypto.randomUUID()
}

export default function App() {
  const [modelId, setModelId] = useState(DEFAULT_MODEL_ID)
  const [temperature, setTemperature] = useState(0.7)
  const [maxTokens, setMaxTokens] = useState(256)
  const [draft, setDraft] = useState("")
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadHistory())
  const [generating, setGenerating] = useState(false)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  const llm = useWebLlm(modelId)
  const selected = MODEL_OPTIONS.find((item) => item.id === modelId) ?? MODEL_OPTIONS[0]
  const resolvedId = llm.gpu ? resolveModelId(modelId, llm.gpu.shaderF16) : modelId
  const modelReady = llm.phase === "ready" && llm.loadedModelId === resolvedId
  const progressValue = Math.round((llm.progress?.progress ?? 0) * 100)

  useEffect(() => {
    saveHistory(messages)
  }, [messages])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, generating])

  const statusLabel = useMemo(() => {
    if (!llm.gpu) return "Checking WebGPU…"
    if (!llm.gpu.supported) return "WebGPU unavailable"
    if (llm.phase === "loading") return "Loading model"
    if (modelReady) return "Ready"
    if (llm.phase === "error") return "Load failed"
    return llm.cached ? "Cached, not loaded" : "Not loaded"
  }, [llm.cached, llm.gpu, llm.phase, modelReady])

  async function sendMessage(text: string) {
    const content = text.trim()
    if (!content || generating) return
    if (!modelReady) {
      llm.setError("Load a model before sending a message.")
      return
    }

    const userMessage: ChatMessage = { id: newId(), role: "user", content }
    const assistantId = newId()
    setMessages((prev) => [
      ...prev,
      userMessage,
      { id: assistantId, role: "assistant", content: "" },
    ])
    setDraft("")
    setGenerating(true)
    llm.setError(null)

    try {
      const history = [...messages, userMessage]
      await llm.generate({
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...history.map((item) => ({ role: item.role, content: item.content })),
        ],
        temperature,
        maxTokens,
        onDelta: (partial) => {
          setMessages((prev) =>
            prev.map((item) =>
              item.id === assistantId ? { ...item, content: partial } : item,
            ),
          )
        },
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : "Generation failed."
      llm.setError(message)
      setMessages((prev) =>
        prev.map((item) =>
          item.id === assistantId && !item.content
            ? { ...item, content: `_${message}_` }
            : item,
        ),
      )
    } finally {
      setGenerating(false)
    }
  }

  function applyPreset(prompt: string) {
    setDraft(prompt)
  }

  function exportChat() {
    const markdown = chatToMarkdown(messages, selected.label)
    downloadMarkdown("webllm-chat.md", markdown)
  }

  function resetConversation() {
    setMessages([])
    clearHistory()
  }

  return (
    <div className="min-h-svh bg-background text-foreground">
      <div className="mx-auto flex min-h-svh max-w-7xl flex-col gap-4 p-4 lg:flex-row">
        <aside className="flex w-full flex-col gap-4 lg:w-80 lg:shrink-0">
          <Card>
            <CardHeader>
              <CardTitle>Local WebGPU LLM Chat</CardTitle>
              <CardDescription>
                Copywriter demo. Models run in this browser. No API keys.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <Badge variant={modelReady ? "default" : "secondary"} data-testid="engine-status">
                  {statusLabel}
                </Badge>
                <span className="max-w-[11rem] truncate text-right text-xs text-muted-foreground" data-testid="tokens-per-sec" title={llm.stats}>
                  {llm.stats === "—" ? "tokens/sec: —" : llm.stats}
                </span>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="model-select">Model</Label>
                <Select
                  value={modelId}
                  onValueChange={setModelId}
                  disabled={llm.phase === "loading" || generating}
                >
                  <SelectTrigger
                    id="model-select"
                    className="w-full"
                    data-testid="model-select"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MODEL_OPTIONS.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.label} · {option.size}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">{selected.blurb}</p>
              </div>

              <div className="flex gap-2">
                <Button
                  className="flex-1"
                  onClick={() => void llm.loadModel()}
                  disabled={!llm.gpu?.supported || llm.phase === "loading" || generating}
                  data-testid="load-model"
                >
                  {llm.phase === "loading" ? (
                    <LoaderCircle className="animate-spin" />
                  ) : (
                    <Cpu />
                  )}
                  {llm.phase === "loading" ? "Loading…" : "Load model"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => void llm.clearCache()}
                  disabled={llm.phase === "loading" || generating}
                  data-testid="clear-cache"
                >
                  <Trash2 />
                  Clear Cache
                </Button>
              </div>

              <div className="grid gap-2" data-testid="progress-panel">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Download / shader compile</span>
                  <span>{progressValue}%</span>
                </div>
                <Progress value={progressValue} data-testid="progress-bar" />
                <p className="min-h-8 text-xs text-muted-foreground">
                  {llm.progress?.text ?? "Load a model to fetch weights and compile shaders."}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Prompt presets</CardTitle>
              <CardDescription>Fictional copy you can send as-is.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {PROMPT_PRESETS.map((preset) => (
                <Button
                  key={preset.id}
                  variant="outline"
                  className="h-auto justify-start whitespace-normal py-2 text-left"
                  onClick={() => applyPreset(preset.prompt)}
                  data-testid={`preset-${preset.id}`}
                >
                  {preset.title}
                </Button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Generation</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid gap-2">
                <div className="flex items-center justify-between">
                  <Label>Temperature</Label>
                  <span className="text-xs text-muted-foreground" data-testid="temperature-value">
                    {temperature.toFixed(2)}
                  </span>
                </div>
                <Slider
                  min={0}
                  max={1.5}
                  step={0.05}
                  value={[temperature]}
                  onValueChange={(value) => setTemperature(value[0] ?? 0.7)}
                  data-testid="temperature-slider"
                />
              </div>
              <div className="grid gap-2">
                <div className="flex items-center justify-between">
                  <Label>Max tokens</Label>
                  <span className="text-xs text-muted-foreground" data-testid="max-tokens-value">
                    {maxTokens}
                  </span>
                </div>
                <Slider
                  min={32}
                  max={1024}
                  step={16}
                  value={[maxTokens]}
                  onValueChange={(value) => setMaxTokens(value[0] ?? 256)}
                  data-testid="max-tokens-slider"
                />
              </div>
            </CardContent>
          </Card>
        </aside>

        <main className="flex min-h-[70vh] flex-1 flex-col gap-3">
          {llm.gpu && !llm.gpu.supported ? (
            <Alert data-testid="webgpu-banner">
              <AlertTitle>WebGPU is required for local inference</AlertTitle>
              <AlertDescription>{llm.gpu.reason}</AlertDescription>
            </Alert>
          ) : null}

          {llm.gpu?.supported ? (
            <Alert data-testid="webgpu-banner">
              <AlertTitle>WebGPU ready</AlertTitle>
              <AlertDescription>{llm.gpu.reason}</AlertDescription>
            </Alert>
          ) : null}

          {!llm.gpu ? (
            <Alert data-testid="webgpu-banner">
              <AlertTitle>Checking WebGPU</AlertTitle>
              <AlertDescription>
                Looking for a local GPU adapter before model download.
              </AlertDescription>
            </Alert>
          ) : null}

          {llm.error ? (
            <Alert variant="destructive" data-testid="error-banner">
              <AlertTitle>Something went wrong</AlertTitle>
              <AlertDescription>{llm.error}</AlertDescription>
            </Alert>
          ) : null}

          <Card className="flex min-h-0 flex-1 flex-col">
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle>Conversation</CardTitle>
                <CardDescription>
                  History stays in this browser via localStorage.
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={exportChat}
                  data-testid="export-markdown"
                >
                  <Download />
                  Export Markdown
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetConversation}
                  data-testid="clear-chat"
                >
                  <Eraser />
                  Clear
                </Button>
              </div>
            </CardHeader>
            <Separator />
            <CardContent className="flex min-h-0 flex-1 flex-col gap-3 pt-4">
              <ScrollArea className="h-[min(52vh,560px)] rounded-lg border p-3">
                <div className="flex flex-col gap-3" data-testid="message-list">
                  {messages.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Load a model, tap a preset, or write a prompt. Replies stream token by token.
                    </p>
                  ) : (
                    messages.map((message) => (
                      <div
                        key={message.id}
                        className={
                          message.role === "user"
                            ? "ml-8 rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground"
                            : "mr-8 rounded-lg bg-muted px-3 py-2 text-sm"
                        }
                      >
                        <p className="mb-1 text-[11px] uppercase tracking-wide opacity-70">
                          {message.role === "user" ? "You" : "Assistant"}
                        </p>
                        <p className="whitespace-pre-wrap">{message.content || "…"}</p>
                      </div>
                    ))
                  )}
                  <div ref={bottomRef} />
                </div>
              </ScrollArea>

              <Textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Write a prompt or apply a preset…"
                className="min-h-28"
                data-testid="chat-input"
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault()
                    void sendMessage(draft)
                  }
                }}
              />
              <div className="flex justify-end gap-2">
                {generating ? (
                  <Button
                    variant="outline"
                    onClick={() => void llm.interrupt()}
                    data-testid="stop-generate"
                  >
                    <Square />
                    Stop
                  </Button>
                ) : null}
                <Button
                  onClick={() => void sendMessage(draft)}
                  disabled={!draft.trim() || generating}
                  data-testid="send-button"
                >
                  <Send />
                  Send
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  )
}
