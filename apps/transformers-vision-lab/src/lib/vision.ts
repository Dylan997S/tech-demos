import {
  env,
  pipeline,
  type ProgressInfo,
  type RawImage,
} from "@huggingface/transformers"

export type VisionTask = "detect" | "depth" | "foreground"
export type DeviceKind = "webgpu" | "wasm"
export type HubHost = "huggingface" | "hf-mirror"

export type Detection = {
  label: string
  score: number
  box: { xmin: number; ymin: number; xmax: number; ymax: number }
}

export type LoadProgress = {
  status: string
  file?: string
  progress: number
  loaded?: number
  total?: number
}

const HF_HOST = "https://huggingface.co/"
const MIRROR_HOST = "https://hf-mirror.com/"

export const TASK_MODELS: Record<
  VisionTask,
  { id: string; label: string; pipeline: string }
> = {
  detect: {
    id: "Xenova/detr-resnet-50",
    label: "DETR ResNet-50",
    pipeline: "object-detection",
  },
  depth: {
    id: "onnx-community/depth-anything-v2-small",
    label: "Depth Anything V2 Small",
    pipeline: "depth-estimation",
  },
  foreground: {
    id: "onnx-community/ormbg-ONNX",
    label: "ORMBG",
    pipeline: "background-removal",
  },
}

type AnyPipeline = {
  (
    image: string,
    options?: { threshold?: number; percentage?: boolean },
  ): Promise<unknown>
}

const pipelines = new Map<string, Promise<AnyPipeline>>()

const OPTIONAL_MISSING_FILES = [
  "tokenizer.json",
  "tokenizer_config.json",
  "generation_config.json",
]

function requestUrl(input: string | URL | Request) {
  if (typeof input === "string") return input
  if (input instanceof URL) return input.href
  return input.url
}

function installOptionalFileFetch() {
  const baseFetch = (env.fetch ?? globalThis.fetch.bind(globalThis)) as (
    input: string | URL | Request,
    init?: RequestInit,
  ) => Promise<Response>
  const wrapped = async (input: string | URL | Request, init?: RequestInit) => {
    const url = requestUrl(input)
    if (OPTIONAL_MISSING_FILES.some((file) => url.includes(`/${file}`))) {
      return new Response(null, { status: 404, statusText: "Not Found" })
    }
    return baseFetch(input, init)
  }
  env.fetch = wrapped
}

installOptionalFileFetch()

export function applyHubHost(host: HubHost) {
  env.remoteHost = host === "hf-mirror" ? MIRROR_HOST : HF_HOST
  env.allowRemoteModels = true
  env.allowLocalModels = false
}

export async function detectDevice(): Promise<DeviceKind> {
  try {
    const gpu = navigator.gpu
    if (!gpu) return "wasm"
    const adapter = await gpu.requestAdapter()
    return adapter ? "webgpu" : "wasm"
  } catch {
    return "wasm"
  }
}

function cacheKey(task: VisionTask, device: DeviceKind, host: HubHost) {
  return `${task}:${device}:${host}`
}

function dtypeFor(device: DeviceKind): "fp16" | "q8" {
  return device === "webgpu" ? "fp16" : "q8"
}

function reportProgress(
  info: ProgressInfo,
  onProgress?: (progress: LoadProgress) => void,
) {
  if (!onProgress) return
  if (info.status === "progress_total") {
    onProgress({
      status: "Downloading model",
      progress: info.progress ?? 0,
    })
    return
  }
  if (info.status === "progress") {
    onProgress({
      status: "Downloading model",
      file: info.file,
      progress: info.progress ?? 0,
      loaded: info.loaded,
      total: info.total,
    })
    return
  }
  if (info.status === "initiate" || info.status === "download") {
    onProgress({
      status: "Starting download",
      file: info.file,
      progress: 0,
    })
    return
  }
  if (info.status === "done") {
    onProgress({
      status: "Preparing model",
      file: info.file,
      progress: 100,
    })
    return
  }
  if (info.status === "ready") {
    onProgress({ status: "Model ready", progress: 100 })
  }
}

async function createPipeline(
  task: VisionTask,
  device: DeviceKind,
  onProgress?: (progress: LoadProgress) => void,
): Promise<AnyPipeline> {
  const model = TASK_MODELS[task].id
  const options = {
    device,
    dtype: dtypeFor(device),
    progress_callback: (info: ProgressInfo) => reportProgress(info, onProgress),
  }

  if (task === "detect") {
    return pipeline("object-detection", model, options)
  }
  if (task === "depth") {
    return pipeline("depth-estimation", model, options)
  }
  return pipeline("background-removal", model, options)
}

export async function loadTaskPipeline(
  task: VisionTask,
  preferredDevice: DeviceKind,
  host: HubHost,
  onProgress?: (progress: LoadProgress) => void,
): Promise<{ pipe: AnyPipeline; device: DeviceKind }> {
  applyHubHost(host)

  const tryLoad = async (device: DeviceKind) => {
    const key = cacheKey(task, device, host)
    const existing = pipelines.get(key)
    if (existing) {
      onProgress?.({ status: "Model ready", progress: 100 })
      return existing
    }
    const pending = createPipeline(task, device, onProgress)
    pipelines.set(key, pending)
    try {
      return await pending
    } catch (error) {
      pipelines.delete(key)
      throw error
    }
  }

  try {
    const pipe = await tryLoad(preferredDevice)
    return { pipe, device: preferredDevice }
  } catch (error) {
    if (preferredDevice === "webgpu") {
      onProgress?.({
        status: "WebGPU unavailable, falling back to WASM",
        progress: 0,
      })
      const pipe = await tryLoad("wasm")
      return { pipe, device: "wasm" }
    }
    throw error
  }
}

export async function runDetection(
  pipe: AnyPipeline,
  image: string,
): Promise<Detection[]> {
  const output = await pipe(image, { threshold: 0.3, percentage: true })
  return output as Detection[]
}

export async function runDepth(pipe: AnyPipeline, image: string) {
  const output = await pipe(image)
  const result = (Array.isArray(output) ? output[0] : output) as {
    depth: RawImage
  }
  return result.depth
}

export async function runForeground(pipe: AnyPipeline, image: string) {
  const output = await pipe(image)
  return (Array.isArray(output) ? output[0] : output) as RawImage
}

export function colorizeDepth(
  gray: { data: Uint8Array | Uint8ClampedArray; width: number; height: number },
  canvas: HTMLCanvasElement,
) {
  canvas.width = gray.width
  canvas.height = gray.height
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  const image = ctx.createImageData(gray.width, gray.height)
  for (let i = 0; i < gray.width * gray.height; i += 1) {
    const value = gray.data[i] / 255
    const [r, g, b] = turbo(value)
    const offset = i * 4
    image.data[offset] = r
    image.data[offset + 1] = g
    image.data[offset + 2] = b
    image.data[offset + 3] = 255
  }
  ctx.putImageData(image, 0, 0)
}

function turbo(t: number): [number, number, number] {
  const x = Math.min(1, Math.max(0, t))
  const r = Math.round(
    255 *
      Math.min(
        1,
        Math.max(
          0,
          0.13572138 +
            x *
              (4.6153926 +
                x * (-42.66032258 + x * (132.13108234 + x * (-152.94239396 + x * 59.28637943)))),
        ),
      ),
  )
  const g = Math.round(
    255 *
      Math.min(
        1,
        Math.max(
          0,
          0.09140261 +
            x *
              (2.19418839 +
                x * (4.84296658 + x * (-14.18503333 + x * (4.27729857 + x * 2.82956604)))),
        ),
      ),
  )
  const b = Math.round(
    255 *
      Math.min(
        1,
        Math.max(
          0,
          0.1066733 +
            x *
              (12.64194608 +
                x * (-60.58204836 + x * (110.36276771 + x * (-89.90310912 + x * 27.34824973)))),
        ),
      ),
  )
  return [r, g, b]
}

export function formatBytes(bytes?: number) {
  if (!bytes || Number.isNaN(bytes)) return ""
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
