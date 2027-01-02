export type ModelOption = {
  id: string
  fallbackId: string
  label: string
  size: string
  blurb: string
}

export const MODEL_OPTIONS: ModelOption[] = [
  {
    id: "SmolLM2-360M-Instruct-q4f16_1-MLC",
    fallbackId: "SmolLM2-360M-Instruct-q4f32_1-MLC",
    label: "SmolLM2 360M",
    size: "~376 MB",
    blurb: "Fastest first load",
  },
  {
    id: "Qwen2.5-0.5B-Instruct-q4f16_1-MLC",
    fallbackId: "Qwen2.5-0.5B-Instruct-q4f32_1-MLC",
    label: "Qwen2.5 0.5B",
    size: "~945 MB",
    blurb: "Balanced copywriting",
  },
  {
    id: "Llama-3.2-1B-Instruct-q4f16_1-MLC",
    fallbackId: "Llama-3.2-1B-Instruct-q4f32_1-MLC",
    label: "Llama 3.2 1B",
    size: "~879 MB",
    blurb: "Stronger instruction following",
  },
]

export const DEFAULT_MODEL_ID = MODEL_OPTIONS[0].id

export function resolveModelId(modelId: string, shaderF16: boolean): string {
  const option = MODEL_OPTIONS.find((item) => item.id === modelId)
  if (!option) return modelId
  return shaderF16 ? option.id : option.fallbackId
}
