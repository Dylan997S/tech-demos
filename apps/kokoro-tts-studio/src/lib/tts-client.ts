import type {
  DevicePreference,
  ModelKind,
  WorkerEvent,
} from "@/lib/tts-protocol"

type LoadOptions = {
  model: ModelKind
  device: DevicePreference
  useMirror: boolean
}

type GenerateResult = {
  sampleRate: number
  samples: Float32Array
  wav: ArrayBuffer
  generationMs: number
}

export class TtsClient {
  private worker: Worker
  private pending = new Map<
    string,
    { resolve: (value: GenerateResult) => void; reject: (error: Error) => void }
  >()
  private loadWaiters: Array<{ resolve: () => void; reject: (error: Error) => void }> = []

  onProgress?: (progress: number, file: string, loaded: number, total: number) => void
  onReady?: (info: { device: string; dtype: string; modelId: string }) => void
  onError?: (message: string) => void

  constructor() {
    this.worker = new Worker(new URL("../workers/tts.worker.ts", import.meta.url), {
      type: "module",
    })
    this.worker.onmessage = (event: MessageEvent<WorkerEvent>) => {
      const message = event.data
      if (message.type === "progress") {
        this.onProgress?.(message.progress, message.file, message.loaded, message.total)
        return
      }
      if (message.type === "ready") {
        this.onReady?.(message)
        this.loadWaiters.splice(0).forEach((waiter) => waiter.resolve())
        return
      }
      if (message.type === "result") {
        const pending = this.pending.get(message.requestId)
        if (pending) {
          this.pending.delete(message.requestId)
          pending.resolve({
            sampleRate: message.sampleRate,
            samples: message.samples,
            wav: message.wav,
            generationMs: message.generationMs,
          })
        }
        return
      }
      if (message.type === "error") {
        const error = new Error(message.message)
        if (message.requestId) {
          const pending = this.pending.get(message.requestId)
          if (pending) {
            this.pending.delete(message.requestId)
            pending.reject(error)
            return
          }
        }
        this.loadWaiters.splice(0).forEach((waiter) => waiter.reject(error))
        this.onError?.(message.message)
      }
    }
    this.worker.onerror = (event) => {
      const error = new Error(event.message || "TTS worker failed")
      this.loadWaiters.splice(0).forEach((waiter) => waiter.reject(error))
      this.pending.forEach((pending) => pending.reject(error))
      this.pending.clear()
      this.onError?.(error.message)
    }
  }

  load(options: LoadOptions): Promise<void> {
    return new Promise((resolve, reject) => {
      this.loadWaiters.push({ resolve, reject })
      this.worker.postMessage({ type: "load", ...options })
    })
  }

  generate(text: string, voice: string, speed: number): Promise<GenerateResult> {
    const requestId = crypto.randomUUID()
    return new Promise((resolve, reject) => {
      this.pending.set(requestId, { resolve, reject })
      this.worker.postMessage({ type: "generate", requestId, text, voice, speed })
    })
  }

  dispose() {
    this.worker.terminate()
    this.pending.clear()
    this.loadWaiters = []
  }
}
