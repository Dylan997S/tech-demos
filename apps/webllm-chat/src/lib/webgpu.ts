export type WebGpuStatus = {
  supported: boolean
  shaderF16: boolean
  reason: string
}

type GpuAdapterLike = {
  features: { has: (name: string) => boolean }
}

type GpuLike = {
  requestAdapter: () => Promise<GpuAdapterLike | null>
}

function getGpu(): GpuLike | undefined {
  return (navigator as Navigator & { gpu?: GpuLike }).gpu
}

export async function detectWebGpu(): Promise<WebGpuStatus> {
  const gpu = getGpu()
  if (!gpu) {
    return {
      supported: false,
      shaderF16: false,
      reason:
        "This browser does not expose WebGPU. Use a recent Chrome, Edge, or another WebGPU-capable browser to run local models. You can still browse presets, settings, and the chat layout.",
    }
  }

  try {
    const adapter = await gpu.requestAdapter()
    if (!adapter) {
      return {
        supported: false,
        shaderF16: false,
        reason:
          "WebGPU is present, but no GPU adapter was available. Local inference needs a working GPU adapter. Presets and the rest of the UI still work.",
      }
    }

    const shaderF16 = adapter.features.has("shader-f16")
    return {
      supported: true,
      shaderF16,
      reason: shaderF16
        ? "WebGPU is ready. Models stay on this device after the first download."
        : "WebGPU is ready. This GPU lacks shader-f16, so the app will load the q4f32 fallback builds.",
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Unknown WebGPU error"
    return {
      supported: false,
      shaderF16: false,
      reason: `WebGPU could not start (${detail}). You can still inspect presets and the chat UI.`,
    }
  }
}
