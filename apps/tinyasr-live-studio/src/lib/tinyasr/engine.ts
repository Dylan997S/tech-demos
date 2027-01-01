import { gunzip, loadCachedBytes, type DownloadProgress } from "./cache"
import {
  MODEL_CDN,
  MODEL_CDN_FALLBACK,
  MODELS,
  type LangId,
  type ModelSpec,
  type TinyEvent,
} from "./types"

export type EngineStatus =
  | { phase: "boot"; message: string }
  | { phase: "download"; message: string; progress: number; cached: boolean }
  | { phase: "ready"; message: string }
  | { phase: "busy"; message: string; progress?: number }
  | { phase: "error"; message: string }

type Listener = {
  onStatus?: (status: EngineStatus) => void
  onEvents?: (events: TinyEvent[], reset?: boolean) => void
  onFileDone?: (info: { rtf: number; lang: string | null }) => void
}

type Waiter = {
  type: string
  resolve: (msg: Record<string, unknown>) => void
  reject: (err: Error) => void
  timer: number
}

function modelByLang(lang: LangId): ModelSpec {
  return MODELS.find((m) => m.id === lang) ?? MODELS[0]
}

async function pickWasm(): Promise<ArrayBuffer> {
  const relaxed = await fetch("/tinyasr/tinyasr-relaxed.wasm")
  if (relaxed.ok) {
    const buf = await relaxed.arrayBuffer()
    if (WebAssembly.validate(buf)) return buf
  }
  const plain = await fetch("/tinyasr/tinyasr.wasm")
  if (!plain.ok) throw new Error("TinyASR WebAssembly failed to load")
  return plain.arrayBuffer()
}

async function loadLocalGzip(path: string): Promise<ArrayBuffer> {
  const res = await fetch(path)
  if (!res.ok) throw new Error(`${path}: ${res.status}`)
  return gunzip(await res.arrayBuffer())
}

export class TinyAsrEngine {
  private worker: Worker | null = null
  private ready = false
  private loaded = new Set<string>()
  private loading = new Map<string, Promise<void>>()
  private listener: Listener = {}
  private waiters: Waiter[] = []

  setListener(listener: Listener) {
    this.listener = listener
  }

  private emit(status: EngineStatus) {
    this.listener.onStatus?.(status)
  }

  private waitFor(type: string): Promise<Record<string, unknown>> {
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        this.waiters = this.waiters.filter((w) => w.timer !== timer)
        reject(new Error(`TinyASR timed out waiting for ${type}`))
      }, 120000)
      this.waiters.push({ type, resolve, reject, timer })
    })
  }

  async boot() {
    this.emit({ phase: "boot", message: "Loading TinyASR WebAssembly…" })
    const [wasm, vad, para] = await Promise.all([
      pickWasm(),
      loadLocalGzip("/models/silero_vad.onnx.gz"),
      loadLocalGzip("/models/tinypar.tpar.gz").catch(() => null),
    ])
    this.worker = new Worker(new URL("../../workers/tinyasr.worker.ts", import.meta.url), { type: "module" })
    this.worker.onmessage = (ev: MessageEvent<Record<string, unknown>>) => this.onWorker(ev.data)
    this.worker.onerror = (ev) => this.emit({ phase: "error", message: ev.message || "TinyASR worker crashed" })
    const ready = this.waitFor("ready")
    this.worker.postMessage({ type: "init", wasm, vad, para }, para ? [wasm, vad, para] : [wasm, vad])
    await ready
    this.ready = true
    this.emit({
      phase: "ready",
      message: "Engine ready. The speech model downloads on first use (~32 MB) and is cached in this browser.",
    })
  }

  private onWorker(msg: Record<string, unknown>) {
    if (msg.type === "error") {
      const err = new Error(String(msg.text || "TinyASR worker error"))
      const pending = this.waiters
      this.waiters = []
      for (const waiter of pending) {
        window.clearTimeout(waiter.timer)
        waiter.reject(err)
      }
      this.emit({ phase: "error", message: err.message })
      return
    }
    const match = this.waiters.findIndex((w) => w.type === msg.type)
    if (match >= 0) {
      const waiter = this.waiters[match]
      this.waiters.splice(match, 1)
      window.clearTimeout(waiter.timer)
      waiter.resolve(msg)
    }
    if (msg.type === "events") {
      this.listener.onEvents?.((msg.ev as TinyEvent[]) ?? [], Boolean(msg.reset))
    } else if (msg.type === "progress") {
      const done = Number(msg.done || 0)
      this.emit({ phase: "busy", message: `Transcribing… ${Math.round(done * 100)}%`, progress: done })
    } else if (msg.type === "filedone") {
      this.listener.onFileDone?.({ rtf: Number(msg.rtf || 0), lang: (msg.lang as string) || null })
    }
  }

  async ensureModel(lang: LangId) {
    if (!this.ready || !this.worker) throw new Error("TinyASR engine is not ready")
    const spec = modelByLang(lang)
    if (this.loaded.has(spec.file)) {
      this.emit({ phase: "ready", message: `${spec.label} model ready (already loaded).` })
      return spec
    }
    const existing = this.loading.get(spec.file)
    if (existing) {
      await existing
      return spec
    }
    const task = (async () => {
      const onProgress = (p: DownloadProgress) => {
        const ratio = p.total ? p.loaded / p.total : 0
        this.emit({
          phase: "download",
          cached: p.cached,
          progress: p.cached ? 1 : ratio,
          message: p.cached
            ? `Loaded ${spec.label} model from cache (${(p.loaded / 1e6).toFixed(1)} MB).`
            : `Downloading ${spec.label} model… ${(p.loaded / 1e6).toFixed(1)} / ${(p.total / 1e6).toFixed(1)} MB`,
        })
      }
      const { bytes, cached } = await loadCachedBytes(
        spec.file,
        [`${MODEL_CDN}${spec.file}.gz`, `${MODEL_CDN_FALLBACK}${spec.file}.gz`],
        onProgress,
      )
      this.emit({
        phase: "download",
        cached,
        progress: 1,
        message: cached ? `Unpacking cached ${spec.label} model…` : `Loading ${spec.label} model into TinyASR…`,
      })
      const unpacked = await gunzip(bytes)
      const loaded = this.waitFor("loaded")
      this.worker!.postMessage({ type: "model", file: spec.file, buf: unpacked }, [unpacked])
      await loaded
      this.loaded.add(spec.file)
      this.emit({
        phase: "ready",
        message: cached
          ? `${spec.label} model ready from cache.`
          : `${spec.label} model downloaded and cached for next time.`,
      })
    })()
    this.loading.set(spec.file, task)
    try {
      await task
    } finally {
      this.loading.delete(spec.file)
    }
    return spec
  }

  async transcribeFile(pcm: Float32Array, lang: LangId) {
    const spec = await this.ensureModel(lang)
    this.emit({ phase: "busy", message: "Transcribing…", progress: 0 })
    const copy = pcm.slice()
    const done = this.waitFor("filedone")
    this.worker!.postMessage({ type: "file", file: spec.file, x: copy, lang: spec.lang }, [copy.buffer])
    await done
  }

  async startLive(lang: LangId) {
    const spec = await this.ensureModel(lang)
    const started = this.waitFor("started")
    this.worker!.postMessage({ type: "start", file: spec.file, lang: spec.lang })
    await started
    this.emit({ phase: "busy", message: "Listening…" })
  }

  pushAudio(pcm: Float32Array) {
    const copy = pcm.slice()
    this.worker?.postMessage({ type: "audio", x: copy }, [copy.buffer])
  }

  async stopLive() {
    if (!this.worker) return
    const stopped = this.waitFor("stopped")
    this.worker.postMessage({ type: "stop" })
    await stopped
  }
}
