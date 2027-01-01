import { useEffect, useRef } from "react"

type WaveformProps = {
  analyser?: AnalyserNode | null
  pcm?: Float32Array | null
  progress?: number
  live?: boolean
}

export function Waveform({ analyser, pcm, progress = 0, live = false }: WaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    let frame = 0
    const draw = () => {
      const { width, height } = canvas
      ctx.clearRect(0, 0, width, height)
      ctx.fillStyle = "oklch(0.97 0 0)"
      ctx.fillRect(0, 0, width, height)
      ctx.strokeStyle = "oklch(0.35 0 0)"
      ctx.lineWidth = 1.5
      ctx.beginPath()
      if (live && analyser) {
        const data = new Uint8Array(analyser.fftSize)
        analyser.getByteTimeDomainData(data)
        for (let i = 0; i < data.length; i++) {
          const x = (i / (data.length - 1)) * width
          const y = (data[i] / 255) * height
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
      } else if (pcm && pcm.length) {
        const step = Math.max(1, Math.floor(pcm.length / width))
        for (let x = 0; x < width; x++) {
          let min = 1
          let max = -1
          const start = x * step
          for (let i = 0; i < step && start + i < pcm.length; i++) {
            const v = pcm[start + i] ?? 0
            if (v < min) min = v
            if (v > max) max = v
          }
          const y1 = ((1 - max) / 2) * height
          const y2 = ((1 - min) / 2) * height
          ctx.moveTo(x, y1)
          ctx.lineTo(x, y2)
        }
      } else {
        ctx.moveTo(0, height / 2)
        ctx.lineTo(width, height / 2)
      }
      ctx.stroke()
      if (!live && progress > 0) {
        ctx.fillStyle = "oklch(0.35 0 0 / 0.12)"
        ctx.fillRect(0, 0, width * Math.min(1, progress), height)
      }
      if (live) frame = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(frame)
  }, [analyser, pcm, progress, live])

  return (
    <canvas
      ref={canvasRef}
      width={960}
      height={120}
      data-testid="waveform"
      className="h-[120px] w-full rounded-lg border bg-muted"
    />
  )
}
