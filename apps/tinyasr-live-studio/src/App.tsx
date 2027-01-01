import { useEffect, useMemo, useRef, useState } from "react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Waveform } from "@/components/Waveform"
import { downloadText, stamp, wordsToSrt, wordsToText } from "@/lib/export"
import { deleteSession, loadSessions, upsertSession } from "@/lib/history"
import { matchReadAlong, READALONG_PRESETS, tokenizeScript } from "@/lib/readalong"
import {
  blobToDataUrl,
  concatPcm,
  decodeToMono16k,
  encodeWav,
  openMic,
  type MicHandle,
} from "@/lib/tinyasr/audio"
import { TinyAsrEngine, type EngineStatus } from "@/lib/tinyasr/engine"
import { MODELS, type LangId, type SessionRecord, type TinyEvent, type TinyWord } from "@/lib/tinyasr/types"

const SAMPLES = [
  {
    id: "en",
    lang: "en" as const,
    label: "English sample",
    url: "/samples/en-weather.wav",
    hint: "The weather is clear today…",
  },
  {
    id: "zh",
    lang: "zh-Hans" as const,
    label: "Chinese sample",
    url: "/samples/zh-weather.wav",
    hint: "今天天气很好…",
  },
]

function applyEvents(prev: TinyWord[], events: TinyEvent[]): { committed: TinyWord[]; partial: TinyWord[] } {
  let committed = prev
  let partial: TinyWord[] = []
  for (const event of events) {
    if (event.type === "commit") committed = [...committed, ...event.words]
    else if (event.type === "replace") committed = event.words
    else if (event.type === "partial") partial = [...(event.open ?? []), ...(event.tail ?? [])]
  }
  return { committed, partial }
}

export default function App() {
  const engineRef = useRef<TinyAsrEngine | null>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const micRef = useRef<MicHandle | null>(null)
  const liveChunks = useRef<Float32Array[]>([])
  const committedRef = useRef<TinyWord[]>([])
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null)

  const [status, setStatus] = useState<EngineStatus>({ phase: "boot", message: "Starting TinyASR…" })
  const [lang, setLang] = useState<LangId>("en")
  const [committed, setCommitted] = useState<TinyWord[]>([])
  const [partial, setPartial] = useState<TinyWord[]>([])
  const [pcm, setPcm] = useState<Float32Array | null>(null)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [playhead, setPlayhead] = useState(0)
  const [duration, setDuration] = useState(0)
  const [recording, setRecording] = useState(false)
  const [busy, setBusy] = useState(false)
  const [readAlong, setReadAlong] = useState(false)
  const [script, setScript] = useState(READALONG_PRESETS.en.text)
  const [sessions, setSessions] = useState<SessionRecord[]>(() => loadSessions())
  const [activeWord, setActiveWord] = useState<number>(-1)

  const words = useMemo(() => [...committed, ...partial], [committed, partial])
  const transcript = useMemo(() => wordsToText(committed.length ? committed : words), [committed, words])
  const tokens = useMemo(() => tokenizeScript(script, lang), [script, lang])
  const matched = useMemo(() => matchReadAlong(tokens, words), [tokens, words])
  const engineReady = status.phase !== "boot" && status.phase !== "error"

  useEffect(() => {
    const engine = new TinyAsrEngine()
    engineRef.current = engine
    engine.setListener({
      onStatus: setStatus,
      onEvents: (events) => {
        const next = applyEvents(committedRef.current, events)
        committedRef.current = next.committed
        setCommitted(next.committed)
        setPartial(next.partial)
      },
    })
    engine.boot().catch((err: unknown) => {
      setStatus({ phase: "error", message: err instanceof Error ? err.message : String(err) })
    })
    return () => {
      micRef.current?.stop()
    }
  }, [])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const onTime = () => {
      setPlayhead(audio.currentTime)
      const t = audio.currentTime
      let idx = -1
      committed.forEach((w, i) => {
        if (w.start <= t) idx = i
      })
      setActiveWord(idx)
    }
    const onMeta = () => setDuration(audio.duration || 0)
    audio.addEventListener("timeupdate", onTime)
    audio.addEventListener("loadedmetadata", onMeta)
    return () => {
      audio.removeEventListener("timeupdate", onTime)
      audio.removeEventListener("loadedmetadata", onMeta)
    }
  }, [committed, audioUrl])

  function resetTranscript() {
    committedRef.current = []
    setCommitted([])
    setPartial([])
    setActiveWord(-1)
  }

  async function persistSession(nextWords: TinyWord[], nextPcm: Float32Array | null, title: string) {
    const wav = nextPcm ? encodeWav(nextPcm) : null
    let audioDataUrl: string | undefined
    if (wav && wav.size < 1_500_000) audioDataUrl = await blobToDataUrl(wav)
    const record: SessionRecord = {
      id: crypto.randomUUID(),
      title,
      createdAt: Date.now(),
      lang,
      words: nextWords,
      transcript: wordsToText(nextWords),
      duration: nextPcm ? nextPcm.length / 16000 : 0,
      audioDataUrl,
    }
    setSessions(upsertSession(record))
  }

  async function transcribeBuffer(buffer: ArrayBuffer, title: string, nextLang = lang) {
    const engine = engineRef.current
    if (!engine) return
    setBusy(true)
    resetTranscript()
    try {
      const decoded = await decodeToMono16k(buffer)
      setPcm(decoded)
      const wav = encodeWav(decoded)
      const url = URL.createObjectURL(wav)
      setAudioUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return url
      })
      await engine.transcribeFile(decoded, nextLang)
      const finalWords = committedRef.current
      await persistSession(finalWords, decoded, title)
      setStatus({
        phase: "ready",
        message: "Done. Click a word to play from that timestamp.",
      })
    } catch (err) {
      setStatus({ phase: "error", message: err instanceof Error ? err.message : String(err) })
    } finally {
      setBusy(false)
    }
  }

  async function playSample(sample: (typeof SAMPLES)[number]) {
    setLang(sample.lang)
    setScript(READALONG_PRESETS[sample.lang].text)
    const res = await fetch(sample.url)
    if (!res.ok) {
      setStatus({ phase: "error", message: `Could not load ${sample.label}` })
      return
    }
    await transcribeBuffer(await res.arrayBuffer(), sample.label, sample.lang)
  }

  async function onUpload(file: File | undefined) {
    if (!file) return
    await transcribeBuffer(await file.arrayBuffer(), file.name)
  }

  async function toggleMic() {
    const engine = engineRef.current
    if (!engine) return
    if (recording) {
      micRef.current?.stop()
      micRef.current = null
      setAnalyser(null)
      setRecording(false)
      setBusy(true)
      try {
        await engine.stopLive()
        const recorded = concatPcm(liveChunks.current)
        setPcm(recorded)
        const wav = encodeWav(recorded)
        const url = URL.createObjectURL(wav)
        setAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev)
          return url
        })
        await persistSession(committedRef.current, recorded, "Microphone recording")
        setStatus({ phase: "ready", message: "Recording stopped. Click a word to play from that timestamp." })
      } catch (err) {
        setStatus({ phase: "error", message: err instanceof Error ? err.message : String(err) })
      } finally {
        setBusy(false)
      }
      return
    }
    setBusy(true)
    resetTranscript()
    liveChunks.current = []
    try {
      await engine.startLive(lang)
      const mic = await openMic((chunk) => {
        liveChunks.current.push(chunk)
        engine.pushAudio(chunk)
      })
      micRef.current = mic
      setAnalyser(mic.analyser)
      setRecording(true)
    } catch (err) {
      setStatus({
        phase: "error",
        message: err instanceof Error ? `Microphone: ${err.message}` : "Microphone unavailable",
      })
    } finally {
      setBusy(false)
    }
  }

  function seekTo(word: TinyWord) {
    const audio = audioRef.current
    if (!audio || !audioUrl) return
    audio.currentTime = word.start
    void audio.play()
  }

  function reopen(session: SessionRecord) {
    setLang(session.lang)
    committedRef.current = session.words
    setCommitted(session.words)
    setPartial([])
    setScript(READALONG_PRESETS[session.lang].text)
    if (session.audioDataUrl) {
      setAudioUrl(session.audioDataUrl)
      void fetch(session.audioDataUrl)
        .then((r) => r.arrayBuffer())
        .then((buf) => decodeToMono16k(buf))
        .then(setPcm)
        .catch(() => setPcm(null))
    }
    setStatus({ phase: "ready", message: `Reopened “${session.title}”.` })
  }

  const progressValue =
    status.phase === "download" ? Math.round(status.progress * 100) : status.phase === "busy" ? Math.round((status.progress ?? 0) * 100) : 0

  return (
    <div className="min-h-svh bg-background">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs tracking-wide text-muted-foreground uppercase">On-device speech studio</p>
            <h1 className="text-2xl font-semibold tracking-tight">TinyASR Live Studio</h1>
            <p className="text-sm text-muted-foreground">
              Record, upload, or play a sample. Transcription runs in this browser with TinyASR WebAssembly.
            </p>
          </div>
          <Badge variant="secondary">No audio leaves this device</Badge>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-4 px-4 py-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
        <section className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Audio input</CardTitle>
              <CardDescription>Microphone, local file, or a bundled sample. No microphone required.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-2">
                {MODELS.map((model) => (
                  <Button
                    key={model.id}
                    size="sm"
                    variant={lang === model.id ? "default" : "outline"}
                    data-testid={`lang-${model.id}`}
                    onClick={() => {
                      setLang(model.id)
                      setScript(READALONG_PRESETS[model.id].text)
                    }}
                  >
                    {model.label}
                  </Button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button data-testid="mic-toggle" onClick={() => void toggleMic()} disabled={!engineReady || (busy && !recording)}>
                  {recording ? "Stop recording" : "Record microphone"}
                </Button>
                <Button variant="outline" asChild>
                  <label className="cursor-pointer">
                    Upload audio
                    <input
                      data-testid="file-input"
                      className="sr-only"
                      type="file"
                      accept="audio/wav,audio/mpeg,audio/mp4,audio/webm,audio/x-m4a,.wav,.mp3,.m4a,.webm"
                      onChange={(e) => void onUpload(e.target.files?.[0])}
                    />
                  </label>
                </Button>
                {SAMPLES.map((sample) => (
                  <Button
                    key={sample.id}
                    variant="secondary"
                    data-testid={`sample-${sample.id}`}
                    disabled={!engineReady || busy || recording}
                    onClick={() => void playSample(sample)}
                  >
                    {sample.label}
                  </Button>
                ))}
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span data-testid="status-text">{status.message}</span>
                  {status.phase === "download" && status.cached ? <Badge>Cached</Badge> : null}
                </div>
                {(status.phase === "download" || status.phase === "busy") && <Progress value={progressValue} />}
              </div>
              {status.phase === "error" ? (
                <Alert variant="destructive" data-testid="error-state">
                  <AlertTitle>Something went wrong</AlertTitle>
                  <AlertDescription>{status.message}</AlertDescription>
                </Alert>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Live waveform</CardTitle>
              <CardDescription>The trace follows the microphone or the decoded clip.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Waveform
                live={recording}
                analyser={analyser}
                pcm={pcm}
                progress={duration ? playhead / duration : 0}
              />
              <audio ref={audioRef} data-testid="audio-player" className="w-full" src={audioUrl ?? undefined} controls />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-2">
              <div>
                <CardTitle>Transcript</CardTitle>
                <CardDescription>Each word keeps its timestamp. Click a word to seek and play.</CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  data-testid="export-txt"
                  disabled={!committed.length}
                  onClick={() => downloadText("tinyasr-transcript.txt", wordsToText(committed), "text/plain")}
                >
                  Export TXT
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  data-testid="export-srt"
                  disabled={!committed.length}
                  onClick={() => downloadText("tinyasr-transcript.srt", wordsToSrt(committed), "application/x-subrip")}
                >
                  Export SRT
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div
                data-testid="transcript"
                className="min-h-36 rounded-lg border bg-muted/40 p-3 text-base leading-8"
              >
                {words.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Transcript appears here after a sample, upload, or recording.</p>
                ) : (
                  words.map((word, i) =>
                    word.text === "\n" || word.text === "\n\n" ? (
                      <span key={`br-${i}`}>{word.text}</span>
                    ) : (
                      <button
                        key={`${word.start}-${i}`}
                        type="button"
                        data-testid="transcript-word"
                        data-start={word.start.toFixed(2)}
                        className={`mr-1 rounded px-0.5 text-left hover:bg-accent ${
                          i === activeWord ? "bg-amber-200 dark:bg-amber-900" : ""
                        } ${i >= committed.length ? "text-muted-foreground" : ""}`}
                        onClick={() => seekTo(word)}
                      >
                        {word.text}
                        <span className="ml-1 align-super text-[10px] text-muted-foreground">{stamp(word.start, false)}</span>
                      </button>
                    ),
                  )
                )}
              </div>
              <p className="sr-only" data-testid="transcript-plain">
                {transcript}
              </p>
            </CardContent>
          </Card>
        </section>

        <aside className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Read-along 跟读高亮</CardTitle>
              <CardDescription>Paste a practice script. Recognized words highlight as they match.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Tabs
                value={readAlong ? "on" : "off"}
                onValueChange={(v) => setReadAlong(v === "on")}
              >
                <TabsList>
                  <TabsTrigger value="off" data-testid="readalong-off">
                    Transcript only
                  </TabsTrigger>
                  <TabsTrigger value="on" data-testid="readalong-on">
                    Read-along
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="on" className="flex flex-col gap-3">
                  <div className="flex flex-wrap gap-2">
                    {MODELS.map((model) => (
                      <Button
                        key={model.id}
                        size="sm"
                        variant="outline"
                        data-testid={`preset-${model.id}`}
                        onClick={() => {
                          setLang(model.id)
                          setScript(READALONG_PRESETS[model.id].text)
                        }}
                      >
                        {READALONG_PRESETS[model.id].label}
                      </Button>
                    ))}
                  </div>
                  <Textarea
                    data-testid="readalong-script"
                    value={script}
                    onChange={(e) => setScript(e.target.value)}
                    rows={4}
                  />
                  <div data-testid="readalong-highlight" className="rounded-lg border p-3 text-base leading-8">
                    {tokens.map((token, i) => (
                      <span
                        key={`${token.raw}-${i}`}
                        data-matched={matched[i] ? "true" : "false"}
                        className={matched[i] ? "rounded bg-emerald-200 px-0.5 dark:bg-emerald-900" : "px-0.5 text-muted-foreground"}
                      >
                        {token.raw}
                        {lang === "zh-Hans" ? "" : " "}
                      </span>
                    ))}
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Session history</CardTitle>
              <CardDescription>Saved in this browser’s localStorage.</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-72">
                <div className="flex flex-col gap-2" data-testid="session-history">
                  {sessions.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No sessions yet.</p>
                  ) : (
                    sessions.map((session) => (
                      <div key={session.id} className="rounded-lg border p-2">
                        <button
                          type="button"
                          className="w-full text-left"
                          data-testid="session-item"
                          onClick={() => reopen(session)}
                        >
                          <div className="text-sm font-medium">{session.title}</div>
                          <div className="line-clamp-2 text-xs text-muted-foreground">{session.transcript}</div>
                        </button>
                        <Button
                          size="xs"
                          variant="ghost"
                          className="mt-1"
                          onClick={() => setSessions(deleteSession(session.id))}
                        >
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
      </main>
    </div>
  )
}
