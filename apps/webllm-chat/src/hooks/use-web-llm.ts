import { useCallback, useEffect, useRef, useState } from "react"
import {
  CreateMLCEngine,
  deleteModelAllInfoInCache,
  hasModelInCache,
  type InitProgressReport,
  type MLCEngine,
} from "@mlc-ai/web-llm"
import { MODEL_OPTIONS, resolveModelId } from "@/lib/models"
import { detectWebGpu, type WebGpuStatus } from "@/lib/webgpu"

export type EnginePhase = "idle" | "checking" | "loading" | "ready" | "error"

export function useWebLlm(selectedModelId: string) {
  const engineRef = useRef<MLCEngine | null>(null)
  const [gpu, setGpu] = useState<WebGpuStatus | null>(null)
  const [phase, setPhase] = useState<EnginePhase>("checking")
  const [progress, setProgress] = useState<InitProgressReport | null>(null)
  const [loadedModelId, setLoadedModelId] = useState<string | null>(null)
  const [cached, setCached] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState<string>("—")

  const refreshCacheFlag = useCallback(async (modelId: string, shaderF16: boolean) => {
    try {
      const resolved = resolveModelId(modelId, shaderF16)
      setCached(await hasModelInCache(resolved))
    } catch {
      setCached(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    detectWebGpu().then(async (status) => {
      if (cancelled) return
      setGpu(status)
      setPhase("idle")
      await refreshCacheFlag(selectedModelId, status.shaderF16)
    })
    return () => {
      cancelled = true
    }
  }, [refreshCacheFlag, selectedModelId])

  const unload = useCallback(async () => {
    if (engineRef.current) {
      await engineRef.current.unload()
      engineRef.current = null
    }
    setLoadedModelId(null)
    setStats("—")
  }, [])

  const loadModel = useCallback(async () => {
    if (!gpu?.supported) {
      setError(gpu?.reason ?? "WebGPU is unavailable.")
      return
    }

    const resolved = resolveModelId(selectedModelId, gpu.shaderF16)
    setError(null)
    setPhase("loading")
    setProgress({ progress: 0, timeElapsed: 0, text: "Starting WebLLM…" })

    try {
      if (engineRef.current && loadedModelId === resolved) {
        setPhase("ready")
        return
      }

      await unload()

      const engine = await CreateMLCEngine(resolved, {
        initProgressCallback: (report) => {
          setProgress(report)
        },
      })
      engineRef.current = engine
      setLoadedModelId(resolved)
      setPhase("ready")
      setProgress({ progress: 1, timeElapsed: 0, text: "Model ready" })
      await refreshCacheFlag(selectedModelId, gpu.shaderF16)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load the model."
      setError(message)
      setPhase("error")
      engineRef.current = null
      setLoadedModelId(null)
    }
  }, [gpu, loadedModelId, refreshCacheFlag, selectedModelId, unload])

  const clearCache = useCallback(async () => {
    setError(null)
    try {
      await unload()
      const ids = MODEL_OPTIONS.flatMap((model) => [model.id, model.fallbackId])
      await Promise.all(ids.map((id) => deleteModelAllInfoInCache(id)))
      setCached(false)
      setProgress(null)
      setPhase("idle")
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not clear the model cache."
      setError(message)
    }
  }, [unload])

  const generate = useCallback(
    async (input: {
      messages: { role: "user" | "assistant" | "system"; content: string }[]
      temperature: number
      maxTokens: number
      onDelta: (text: string) => void
    }) => {
      const engine = engineRef.current
      if (!engine) {
        throw new Error("Load a model before chatting.")
      }

      const stream = await engine.chat.completions.create({
        messages: input.messages,
        temperature: input.temperature,
        max_tokens: input.maxTokens,
        stream: true,
      })

      let full = ""
      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content ?? ""
        if (delta) {
          full += delta
          input.onDelta(full)
        }
      }

      const runtime = await engine.runtimeStatsText()
      setStats(runtime || "—")
      return full
    },
    [],
  )

  const interrupt = useCallback(async () => {
    await engineRef.current?.interruptGenerate()
  }, [])

  return {
    gpu,
    phase,
    progress,
    loadedModelId,
    cached,
    error,
    stats,
    loadModel,
    clearCache,
    generate,
    interrupt,
    setError,
  }
}
