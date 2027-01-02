import { useEffect, useRef } from "react"
import { peaksFromSamples } from "@/lib/wav"

type WaveformPlayerProps = {
  samples: Float32Array | null
  progress: number
}

export function WaveformPlayer({ samples, progress }: WaveformPlayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext("2d")
    if (!context) return

    const draw = () => {
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      const ratio = window.devicePixelRatio || 1
      canvas.width = Math.max(1, Math.floor(width * ratio))
      canvas.height = Math.max(1, Math.floor(height * ratio))
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      context.clearRect(0, 0, width, height)

      const styles = getComputedStyle(canvas)
      const idle = styles.getPropertyValue("--muted-foreground").trim() || "#737373"
      const active = styles.getPropertyValue("--foreground").trim() || "#171717"
      const peaks = samples ? peaksFromSamples(samples, Math.max(48, Math.floor(width / 4))) : []
      const barWidth = peaks.length > 0 ? width / peaks.length : width
      const playX = width * Math.min(1, Math.max(0, progress))

      peaks.forEach((peak, index) => {
        const x = index * barWidth
        const magnitude = Math.max(0.04, peak)
        const barHeight = magnitude * (height - 8)
        const y = (height - barHeight) / 2
        context.fillStyle = x <= playX ? active : idle
        context.globalAlpha = x <= playX ? 0.95 : 0.45
        context.fillRect(x + 0.6, y, Math.max(1.2, barWidth - 1.4), barHeight)
      })

      if (!samples) {
        context.globalAlpha = 0.35
        context.fillStyle = idle
        context.fillRect(0, height / 2 - 1, width, 2)
      }

      context.globalAlpha = 1
      context.fillStyle = active
      context.fillRect(playX, 4, 1.5, height - 8)
    }

    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [samples, progress])

  return (
    <canvas
      ref={canvasRef}
      data-testid="waveform"
      className="h-24 w-full rounded-lg bg-muted/60"
      aria-label="Generated audio waveform"
    />
  )
}
