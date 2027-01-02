import { useEffect, useRef, useState } from "react"
import { loadAmmo } from "./loadAmmo"
import { SoftBodyLab } from "./SoftBodyLab"
import type { LabParams, SceneId } from "./types"

type LabCanvasProps = {
  sceneId: SceneId
  params: LabParams
  paused: boolean
  resetNonce: number
  spawnNonce: number
  onFps: (fps: number) => void
}

export function LabCanvas({
  sceneId,
  params,
  paused,
  resetNonce,
  spawnNonce,
  onFps,
}: LabCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const labRef = useRef<SoftBodyLab | null>(null)
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const host = hostRef.current
    if (!canvas || !host) return

    let cancelled = false
    let lab: SoftBodyLab | null = null
    let observer: ResizeObserver | null = null

    loadAmmo()
      .then((ammo) => {
        if (cancelled) return
        lab = new SoftBodyLab(canvas, ammo, params)
        lab.onFps = onFps
        lab.setScene(sceneId)
        lab.setPaused(paused)
        lab.start()
        labRef.current = lab
        observer = new ResizeObserver(() => lab?.resize())
        observer.observe(host)
        setStatus("ready")
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setStatus("error")
        setError(err instanceof Error ? err.message : "Failed to load Ammo.js")
      })

    return () => {
      cancelled = true
      observer?.disconnect()
      lab?.dispose()
      labRef.current = null
    }
    // Mount once; live props are applied in later effects.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    labRef.current?.setScene(sceneId)
  }, [sceneId])

  useEffect(() => {
    labRef.current?.setParams(params)
  }, [params])

  useEffect(() => {
    labRef.current?.setPaused(paused)
  }, [paused])

  useEffect(() => {
    if (resetNonce === 0) return
    labRef.current?.resetScene()
  }, [resetNonce])

  useEffect(() => {
    if (spawnNonce === 0) return
    labRef.current?.spawnJelly()
  }, [spawnNonce])

  useEffect(() => {
    const lab = labRef.current
    if (lab) lab.onFps = onFps
  }, [onFps])

  return (
    <div ref={hostRef} className="relative h-full min-h-0 w-full bg-[#12141a]">
      <canvas
        ref={canvasRef}
        data-testid="lab-canvas"
        className="block h-full w-full touch-none"
      />
      {status !== "ready" ? (
        <div className="absolute inset-0 flex items-center justify-center bg-[#12141a]/80 text-xs text-muted-foreground">
          {status === "loading" ? "Loading Ammo.js WASM…" : error}
        </div>
      ) : null}
    </div>
  )
}
