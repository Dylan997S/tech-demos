import { palmCenter } from "@/lib/hands"
import type { HandFrame } from "@/lib/types"

type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  hue: number
  size: number
}

export class ParticleField {
  private particles: Particle[] = []
  private lastGesture = "None"
  width = 1
  height = 1

  resize(width: number, height: number) {
    this.width = width
    this.height = height
    if (this.particles.length === 0) {
      this.spawn(520)
    }
  }

  private spawn(count: number) {
    this.particles = Array.from({ length: count }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.6,
      hue: 180 + Math.random() * 80,
      size: 1.4 + Math.random() * 2.2,
    }))
  }

  step(frame: HandFrame) {
    const palm =
      frame.landmarks.length >= 21
        ? palmCenter(frame.landmarks)
        : null
    const px = palm ? palm.x * this.width : this.width / 2
    const py = palm ? palm.y * this.height : this.height / 2
    const tip =
      frame.landmarks.length >= 21
        ? {
            x: frame.landmarks[8].x * this.width,
            y: frame.landmarks[8].y * this.height,
          }
        : { x: px, y: py }

    if (frame.gesture === "Victory" && this.lastGesture !== "Victory") {
      for (const particle of this.particles) {
        const dx = particle.x - px
        const dy = particle.y - py
        const dist = Math.hypot(dx, dy) || 1
        particle.vx += (dx / dist) * 8
        particle.vy += (dy / dist) * 8
      }
    }
    this.lastGesture = frame.gesture

    for (const particle of this.particles) {
      const dx = px - particle.x
      const dy = py - particle.y
      const dist = Math.hypot(dx, dy) || 1

      if (frame.gesture === "Open_Palm") {
        particle.vx += (dx / dist) * 0.18
        particle.vy += (dy / dist) * 0.18
      } else if (frame.gesture === "Closed_Fist") {
        particle.vx -= (dx / dist) * 0.28
        particle.vy -= (dy / dist) * 0.28
      } else if (frame.gesture === "Thumb_Up") {
        particle.vx += (-dy / dist) * 0.22
        particle.vy += (dx / dist) * 0.22
        particle.vx += (dx / dist) * 0.04
        particle.vy += (dy / dist) * 0.04
      } else if (frame.gesture === "Pointing_Up") {
        const tx = tip.x - particle.x
        const ty = tip.y - particle.y
        const td = Math.hypot(tx, ty) || 1
        particle.vx += (tx / td) * 0.22
        particle.vy += (ty / td) * 0.22
      } else if (palm) {
        particle.vx += (dx / dist) * 0.03
        particle.vy += (dy / dist) * 0.03
      }

      particle.vx += (Math.random() - 0.5) * 0.05
      particle.vy += (Math.random() - 0.5) * 0.05
      particle.vx *= 0.96
      particle.vy *= 0.96
      particle.x += particle.vx
      particle.y += particle.vy

      if (particle.x < 0) particle.x += this.width
      if (particle.x > this.width) particle.x -= this.width
      if (particle.y < 0) particle.y += this.height
      if (particle.y > this.height) particle.y -= this.height
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = "rgba(6, 8, 16, 0.28)"
    ctx.fillRect(0, 0, this.width, this.height)

    for (const particle of this.particles) {
      ctx.beginPath()
      ctx.fillStyle = `hsla(${particle.hue}, 90%, 68%, 0.9)`
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}
