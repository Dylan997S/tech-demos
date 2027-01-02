import { useEffect, useMemo, useRef, useState } from "react"
import { Download, Pause, Play, Sparkles, Trash2 } from "lucide-react"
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
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { WaveformPlayer } from "@/components/WaveformPlayer"
import { deleteClip, listClips, saveClip, type HistoryClip } from "@/lib/history"
import { PRESETS } from "@/lib/presets"
import { TtsClient } from "@/lib/tts-client"
import type { DevicePreference, ModelKind } from "@/lib/tts-protocol"
import { VOICES, voiceLabel } from "@/lib/voices"
import { downloadBlob, wavBlob } from "@/lib/wav"

type Take = {
  samples: Float32Array
  wav: Blob
  durationSec: number
  generationMs: number
  rtf: number
  voice: string
  text: string
}

const MIRROR_KEY = "kokoro-tts-studio:mirror"

function formatSeconds(value: number) {
  return `${value.toFixed(2)}s`
}

export default function App() {
  const [text, setText] = useState(PRESETS[0]?.text ?? "")
  const [voice, setVoice] = useState(PRESETS[0]?.voice ?? "af_heart")
  const [speed, setSpeed] = useState(1)
  const [model, setModel] = useState<ModelKind>("en")
  const [devicePref, setDevicePref] = useState<DevicePreference>("auto")
  const [useMirror, setUseMirror] = useState(() => localStorage.getItem(MIRROR_KEY) === "1")
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle")
  const [progress, setProgress] = useState(0)
  const [progressFile, setProgressFile] = useState("Waiting to load Kokoro…")
  const [runtime, setRuntime] = useState("—")
  const [error, setError] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const [take, setTake] = useState<Take | null>(null)
  const [playing, setPlaying] = useState(false)
  const [playProgress, setPlayProgress] = useState(0)
  const [history, setHistory] = useState<HistoryClip[]>([])

  const clientRef = useRef<TtsClient | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const objectUrlRef = useRef<string | null>(null)

  const ready = status === "ready"
  const canGenerate = ready && text.trim().length > 0 && !generating

  const stats = useMemo(() => {
    if (!take) return null
    return {
      duration: formatSeconds(take.durationSec),
      generation: formatSeconds(take.generationMs / 1000),
      rtf: take.rtf.toFixed(2),
    }
  }, [take])

  useEffect(() => {
    void refreshHistory()
  }, [])

  useEffect(() => {
    localStorage.setItem(MIRROR_KEY, useMirror ? "1" : "0")
  }, [useMirror])

  useEffect(() => {
    const client = new TtsClient()
    clientRef.current = client
    setStatus("loading")
    setProgress(0)
    setError(null)
    setProgressFile("Starting model download…")
    setRuntime("—")

    client.onProgress = (value, file, loaded) => {
      setProgress(Math.max(0, Math.min(100, value)))
      const megabytes = loaded > 0 ? ` · ${(loaded / (1024 * 1024)).toFixed(1)} MB` : ""
      setProgressFile(`${file}${megabytes}`)
    }
    client.onReady = (info) => {
      setStatus("ready")
      setProgress(100)
      setProgressFile("Model ready")
      setRuntime(`${info.device.toUpperCase()} · ${info.dtype}`)
    }
    client.onError = (message) => {
      setStatus("error")
      setError(message)
    }

    void client.load({ model, device: devicePref, useMirror }).catch((loadError: unknown) => {
      setStatus("error")
      setError(loadError instanceof Error ? loadError.message : String(loadError))
    })

    return () => {
      client.dispose()
      if (clientRef.current === client) clientRef.current = null
    }
  }, [model, devicePref, useMirror])

  useEffect(() => {
    return () => {
      audioRef.current?.pause()
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    }
  }, [])

  async function refreshHistory() {
    try {
      setHistory(await listClips())
    } catch (historyError) {
      console.warn(historyError)
    }
  }

  function applyPreset(id: string) {
    const preset = PRESETS.find((item) => item.id === id)
    if (!preset) return
    setText(preset.text)
    setVoice(preset.voice)
    if (preset.language === "zh") setModel("zh")
    if (preset.language === "en" && model === "zh") setModel("en")
  }

  async function generate() {
    const client = clientRef.current
    if (!client || !canGenerate) return
    setGenerating(true)
    setError(null)
    stopPlayback()
    try {
      const result = await client.generate(text.trim(), voice, speed)
      const durationSec = result.samples.length / result.sampleRate
      const nextTake: Take = {
        samples: result.samples,
        wav: wavBlob(result.samples, result.sampleRate),
        durationSec,
        generationMs: result.generationMs,
        rtf: durationSec > 0 ? result.generationMs / 1000 / durationSec : 0,
        voice,
        text: text.trim(),
      }
      setTake(nextTake)
      setPlayProgress(0)
      await saveClip({
        id: crypto.randomUUID(),
        createdAt: Date.now(),
        text: nextTake.text,
        voice: nextTake.voice,
        speed,
        durationSec: nextTake.durationSec,
        generationMs: nextTake.generationMs,
        rtf: nextTake.rtf,
        wav: nextTake.wav,
      })
      await refreshHistory()
    } catch (generateError) {
      setError(generateError instanceof Error ? generateError.message : String(generateError))
    } finally {
      setGenerating(false)
    }
  }

  function stopPlayback() {
    audioRef.current?.pause()
    setPlaying(false)
  }

  async function playTake(blob = take?.wav, samples = take?.samples) {
    if (!blob || !samples) return
    if (playing) {
      stopPlayback()
      return
    }
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    const url = URL.createObjectURL(blob)
    objectUrlRef.current = url
    const audio = new Audio(url)
    audioRef.current = audio
    audio.ontimeupdate = () => {
      if (audio.duration > 0) setPlayProgress(audio.currentTime / audio.duration)
    }
    audio.onended = () => {
      setPlaying(false)
      setPlayProgress(1)
    }
    await audio.play()
    setPlaying(true)
    if (!take || take.samples !== samples) {
      setTake((current) =>
        current
          ? current
          : {
              samples,
              wav: blob,
              durationSec: samples.length / 24000,
              generationMs: 0,
              rtf: 0,
              voice,
              text,
            },
      )
    }
  }

  async function restoreClip(clip: HistoryClip) {
    const buffer = await clip.wav.arrayBuffer()
    const decoded = await decodeWav(buffer)
    setText(clip.text)
    setVoice(clip.voice)
    setSpeed(clip.speed)
    setTake({
      samples: decoded.samples,
      wav: clip.wav,
      durationSec: clip.durationSec,
      generationMs: clip.generationMs,
      rtf: clip.rtf,
      voice: clip.voice,
      text: clip.text,
    })
    setPlayProgress(0)
    stopPlayback()
  }

  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs tracking-[0.18em] text-muted-foreground uppercase">
              Local voiceover studio
            </p>
            <h1 className="text-2xl font-medium tracking-tight">Kokoro TTS Studio</h1>
            <p className="text-sm text-muted-foreground">
              Kokoro 82M runs in this browser. No API keys, no backend.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant={ready ? "default" : "secondary"} data-testid="model-status">
              {status === "ready" ? "Model ready" : status === "error" ? "Load failed" : "Loading model"}
            </Badge>
            <Badge variant="outline" data-testid="runtime-badge">
              {runtime}
            </Badge>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-4 px-4 py-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Presets</CardTitle>
              <CardDescription>English scripts, plus an experimental Chinese sample.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`preset-${preset.id}`}
                  onClick={() => applyPreset(preset.id)}
                  className="w-full rounded-lg border px-3 py-2 text-left hover:bg-muted"
                >
                  <div className="text-sm font-medium">{preset.title}</div>
                  <div className="text-xs text-muted-foreground">{preset.description}</div>
                </button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>History</CardTitle>
              <CardDescription>Clips stay in IndexedDB on this device.</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-64">
                <div className="space-y-2 pr-2" data-testid="history-list">
                  {history.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No clips yet.</p>
                  ) : (
                    history.map((clip) => (
                      <div key={clip.id} className="rounded-lg border p-2">
                        <button
                          type="button"
                          className="w-full text-left"
                          onClick={() => void restoreClip(clip)}
                        >
                          <div className="truncate text-sm">{clip.text}</div>
                          <div className="text-xs text-muted-foreground">
                            {voiceLabel(clip.voice)} · {formatSeconds(clip.durationSec)}
                          </div>
                        </button>
                        <Button
                          variant="ghost"
                          size="xs"
                          className="mt-1"
                          onClick={() =>
                            void deleteClip(clip.id).then(() => refreshHistory())
                          }
                        >
                          <Trash2 />
                          Delete
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </aside>

        <section className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Model</CardTitle>
              <CardDescription>
                First visit downloads quantized weights from Hugging Face. Later visits reuse the browser cache.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 md:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Language model</Label>
                  <Select value={model} onValueChange={(value) => setModel(value as ModelKind)}>
                    <SelectTrigger className="w-full" data-testid="model-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English · Kokoro 82M v1.0</SelectItem>
                      <SelectItem value="zh">Chinese · v1.1-zh experimental</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Device</Label>
                  <Select
                    value={devicePref}
                    onValueChange={(value) => setDevicePref(value as DevicePreference)}
                  >
                    <SelectTrigger className="w-full" data-testid="device-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto">Auto · WebGPU then WASM</SelectItem>
                      <SelectItem value="webgpu">WebGPU</SelectItem>
                      <SelectItem value="wasm">WASM · q8</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end justify-between gap-3 rounded-lg border px-3 py-2">
                  <div>
                    <Label htmlFor="mirror-toggle">HF mirror</Label>
                    <p className="text-xs text-muted-foreground">hf-mirror.com for mainland China</p>
                  </div>
                  <Switch
                    id="mirror-toggle"
                    data-testid="mirror-toggle"
                    checked={useMirror}
                    onCheckedChange={setUseMirror}
                  />
                </div>
              </div>

              {model === "zh" ? (
                <p className="rounded-lg bg-muted px-3 py-2 text-sm" data-testid="zh-warning">
                  Official kokoro-js is English-first and does not ship Mandarin phonemes or
                  Chinese voices. This switcher attempts `onnx-community/Kokoro-82M-v1.1-zh-ONNX`
                  and will show a clear error if synthesis cannot run cleanly. Use the English
                  presets for a reliable demo.
                </p>
              ) : null}

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span data-testid="progress-label">{progressFile}</span>
                  <span data-testid="progress-value">{Math.round(progress)}%</span>
                </div>
                <Progress value={progress} data-testid="download-progress" />
              </div>
              {error ? (
                <p className="text-sm text-destructive" data-testid="error-text">
                  {error}
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Script</CardTitle>
              <CardDescription>Write or paste a short English script, then generate a take.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                data-testid="script-editor"
                value={text}
                onChange={(event) => setText(event.target.value)}
                className="min-h-40"
              />
              <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_180px]">
                <div className="space-y-1.5">
                  <Label>Voice</Label>
                  <Select value={voice} onValueChange={setVoice}>
                    <SelectTrigger className="w-full" data-testid="voice-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {VOICES.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {voiceLabel(item.id)} · {item.grade}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Speed</Label>
                    <span className="text-sm text-muted-foreground" data-testid="speed-value">
                      {speed.toFixed(2)}×
                    </span>
                  </div>
                  <Slider
                    min={0.6}
                    max={1.6}
                    step={0.05}
                    value={[speed]}
                    onValueChange={(value) => setSpeed(value[0] ?? 1)}
                    data-testid="speed-slider"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button data-testid="generate-button" disabled={!canGenerate} onClick={() => void generate()}>
                  <Sparkles />
                  {generating ? "Generating…" : "Generate"}
                </Button>
                <Button
                  variant="outline"
                  data-testid="play-button"
                  disabled={!take}
                  onClick={() => void playTake()}
                >
                  {playing ? <Pause /> : <Play />}
                  {playing ? "Pause" : "Play"}
                </Button>
                <Button
                  variant="outline"
                  data-testid="download-button"
                  disabled={!take}
                  onClick={() => take && downloadBlob(take.wav, "kokoro-take.wav")}
                >
                  <Download />
                  Download WAV
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Take</CardTitle>
              <CardDescription>Waveform is drawn from the generated PCM samples.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <WaveformPlayer samples={take?.samples ?? null} progress={playProgress} />
              <Separator />
              <div className="grid grid-cols-3 gap-3 text-sm" data-testid="stats">
                <Stat label="Duration" value={stats?.duration ?? "—"} testId="stat-duration" />
                <Stat label="Generate" value={stats?.generation ?? "—"} testId="stat-generate" />
                <Stat label="RTF" value={stats?.rtf ?? "—"} testId="stat-rtf" />
              </div>
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  )
}

function Stat({ label, value, testId }: { label: string; value: string; testId: string }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-medium" data-testid={testId}>
        {value}
      </div>
    </div>
  )
}

async function decodeWav(buffer: ArrayBuffer): Promise<{ samples: Float32Array }> {
  const view = new DataView(buffer)
  const dataOffset = 44
  const length = (buffer.byteLength - dataOffset) / 2
  const samples = new Float32Array(length)
  for (let i = 0; i < length; i += 1) {
    samples[i] = view.getInt16(dataOffset + i * 2, true) / 0x8000
  }
  return { samples }
}
