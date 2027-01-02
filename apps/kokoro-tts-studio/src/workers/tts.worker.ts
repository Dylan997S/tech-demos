/// <reference lib="webworker" />

import { KokoroTTS, TextSplitterStream, type GenerateOptions } from "kokoro-js"
import { env as transformersEnv } from "@huggingface/transformers"
import { concatAudio, encodeWav } from "../lib/wav"
import {
  EN_MODEL_ID,
  ZH_MODEL_ID,
  type DevicePreference,
  type ModelKind,
  type WorkerRequest,
} from "../lib/tts-protocol"

const HF_HOST = "https://huggingface.co/"
const MIRROR_HOST = "https://hf-mirror.com/"

let tts: KokoroTTS | null = null
let loading: Promise<void> | null = null

const originalFetch = self.fetch.bind(self)
let mirrorEnabled = false

self.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  if (!mirrorEnabled) return originalFetch(input, init)
  return originalFetch(rewriteMirror(input), init)
}) as typeof fetch

function rewriteMirror(input: RequestInfo | URL): RequestInfo | URL {
  const rewrite = (url: string) =>
    url
      .replaceAll("https://huggingface.co", "https://hf-mirror.com")
      .replaceAll("https://hf.co", "https://hf-mirror.com")

  if (typeof input === "string") return rewrite(input)
  if (input instanceof URL) return new URL(rewrite(input.toString()))
  if (input instanceof Request) {
    const next = rewrite(input.url)
    return next === input.url ? input : new Request(next, input)
  }
  return input
}

function applyMirror(useMirror: boolean) {
  mirrorEnabled = useMirror
  transformersEnv.remoteHost = useMirror ? MIRROR_HOST : HF_HOST
  transformersEnv.allowLocalModels = false
}

function post(message: unknown, transfer?: Transferable[]) {
  self.postMessage(message, transfer ?? [])
}

function detectWebGpu(): boolean {
  return typeof navigator !== "undefined" && "gpu" in navigator
}

async function loadModel(model: ModelKind, devicePref: DevicePreference, useMirror: boolean) {
  applyMirror(useMirror)
  tts = null

  const modelId = model === "zh" ? ZH_MODEL_ID : EN_MODEL_ID
  const wantGpu = devicePref === "webgpu" || (devicePref === "auto" && detectWebGpu())

  const files = new Map<string, { loaded: number; total: number; done: boolean }>()
  const progress_callback = (item: {
    status?: string
    file?: string
    loaded?: number
    total?: number
    progress?: number
  }) => {
    if (!item?.file) return
    const previous = files.get(item.file) ?? { loaded: 0, total: 0, done: false }
    const loaded = item.loaded ?? previous.loaded
    const total = item.total ?? previous.total
    files.set(item.file, {
      loaded: item.status === "done" ? Math.max(loaded, total, previous.loaded) : loaded,
      total,
      done: item.status === "done" || previous.done,
    })

    let loadedSum = 0
    let totalSum = 0
    let knownTotal = true
    for (const file of files.values()) {
      loadedSum += file.loaded
      if (file.total > 0) totalSum += file.total
      else knownTotal = false
    }
    const progress = knownTotal && totalSum > 0 ? (loadedSum / totalSum) * 100 : Math.min(95, files.size * 12)
    post({
      type: "progress",
      progress,
      file: item.file,
      loaded: loadedSum,
      total: totalSum,
    })
  }

  const tryLoad = async (device: "webgpu" | "wasm") => {
    const dtype = device === "webgpu" ? "fp32" : "q8"
    const instance = await KokoroTTS.from_pretrained(modelId, {
      dtype,
      device,
      progress_callback,
    })
    return { instance, device, dtype }
  }

  try {
    const loaded = wantGpu ? await tryLoad("webgpu") : await tryLoad("wasm")
    tts = loaded.instance
    post({
      type: "ready",
      device: loaded.device,
      dtype: loaded.dtype,
      modelId,
    })
  } catch (error) {
    if (wantGpu && devicePref !== "webgpu") {
      const loaded = await tryLoad("wasm")
      tts = loaded.instance
      post({
        type: "ready",
        device: loaded.device,
        dtype: loaded.dtype,
        modelId,
      })
      return
    }
    throw error
  }
}

async function generate(requestId: string, text: string, voice: string, speed: number) {
  if (!tts) throw new Error("Model is not loaded yet.")
  const started = performance.now()
  const chunks: Float32Array[] = []
  let sampleRate = 24000

  const selectedVoice = voice as GenerateOptions["voice"]
  // kokoro-js stream(string) never closes its splitter, so a finished script hangs.
  const splitter = new TextSplitterStream()
  splitter.push(text)
  splitter.close()

  for await (const part of tts.stream(splitter, { voice: selectedVoice, speed })) {
    chunks.push(part.audio.audio)
    sampleRate = part.audio.sampling_rate
  }

  if (chunks.length === 0) {
    const audio = await tts.generate(text, { voice: selectedVoice, speed })
    chunks.push(audio.audio)
    sampleRate = audio.sampling_rate
  }

  const samples = concatAudio(chunks, Math.round(sampleRate * 0.08))
  const wav = encodeWav(samples, sampleRate)
  const generationMs = performance.now() - started
  const copy = samples.slice()
  post(
    {
      type: "result",
      requestId,
      sampleRate,
      samples: copy,
      wav,
      generationMs,
    },
    [copy.buffer, wav],
  )
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const message = event.data
  try {
    if (message.type === "load") {
      loading = loadModel(message.model, message.device, message.useMirror)
      await loading
      loading = null
      return
    }

    if (message.type === "generate") {
      if (loading) await loading
      await generate(message.requestId, message.text, message.voice, message.speed)
    }
  } catch (error) {
    loading = null
    post({
      type: "error",
      requestId: message.type === "generate" ? message.requestId : undefined,
      message: error instanceof Error ? error.message : String(error),
    })
  }
}
