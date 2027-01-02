import type { HandFrame } from "@/lib/types"

type StrokePoint = { x: number; y: number }

export class AirDrawing {
  private strokes: StrokePoint[][] = []
  private current: StrokePoint[] | null = null
  width = 1
  height = 1
  clearedAt = 0

  resize(width: number, height: number) {
    this.width = width
    this.height = height
  }

  clear() {
    this.strokes = []
    this.current = null
    this.clearedAt = performance.now()
  }

  step(frame: HandFrame) {
    if (frame.gesture === "Open_Palm" && frame.confidence > 0.55) {
      if (this.strokes.length > 0 || this.current) {
        this.clear()
      }
      return
    }

    if (frame.landmarks.length < 21) {
      this.current = null
      return
    }

    const tip = {
      x: frame.landmarks[8].x * this.width,
      y: frame.landmarks[8].y * this.height,
    }

    if (frame.pinching) {
      if (!this.current) {
        this.current = [tip]
        this.strokes.push(this.current)
      } else {
        const last = this.current[this.current.length - 1]
        if (Math.hypot(tip.x - last.x, tip.y - last.y) > 1.5) {
          this.current.push(tip)
        }
      }
    } else {
      this.current = null
    }
  }

  draw(ctx: CanvasRenderingContext2D, frame: HandFrame) {
    ctx.fillStyle = "#070910"
    ctx.fillRect(0, 0, this.width, this.height)

    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.strokeStyle = "#7dd3fc"
    ctx.lineWidth = 4

    for (const stroke of this.strokes) {
      if (stroke.length < 2) continue
      ctx.beginPath()
      ctx.moveTo(stroke[0].x, stroke[0].y)
      for (let i = 1; i < stroke.length; i += 1) {
        ctx.lineTo(stroke[i].x, stroke[i].y)
      }
      ctx.stroke()
    }

    if (frame.landmarks.length >= 21) {
      const tip = frame.landmarks[8]
      ctx.beginPath()
      ctx.fillStyle = frame.pinching ? "#fbbf24" : "#e2e8f0"
      ctx.arc(tip.x * this.width, tip.y * this.height, frame.pinching ? 9 : 6, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}
