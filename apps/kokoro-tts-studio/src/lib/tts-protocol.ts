export const EN_MODEL_ID = "onnx-community/Kokoro-82M-v1.0-ONNX"
export const ZH_MODEL_ID = "onnx-community/Kokoro-82M-v1.1-zh-ONNX"

export type DevicePreference = "auto" | "webgpu" | "wasm"
export type ModelKind = "en" | "zh"

export type LoadRequest = {
  type: "load"
  model: ModelKind
  device: DevicePreference
  useMirror: boolean
}

export type GenerateRequest = {
  type: "generate"
  requestId: string
  text: string
  voice: string
  speed: number
}

export type WorkerRequest = LoadRequest | GenerateRequest

export type ProgressEvent = {
  type: "progress"
  progress: number
  file: string
  loaded: number
  total: number
}

export type ReadyEvent = {
  type: "ready"
  device: "webgpu" | "wasm"
  dtype: string
  modelId: string
}

export type ResultEvent = {
  type: "result"
  requestId: string
  sampleRate: number
  samples: Float32Array
  wav: ArrayBuffer
  generationMs: number
}

export type ErrorEvent = {
  type: "error"
  requestId?: string
  message: string
}

export type WorkerEvent = ProgressEvent | ReadyEvent | ResultEvent | ErrorEvent
