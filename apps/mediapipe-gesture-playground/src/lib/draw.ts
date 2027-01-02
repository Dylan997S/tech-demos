import { HAND_CONNECTIONS, type Landmark } from "@/lib/types"

export function drawCover(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  width: number,
  height: number,
  mirror: boolean,
) {
  const sw =
    "videoWidth" in source && source.videoWidth
      ? source.videoWidth
      : "naturalWidth" in source && source.naturalWidth
        ? source.naturalWidth
        : "width" in source
          ? Number(source.width)
          : width
  const sh =
    "videoHeight" in source && source.videoHeight
      ? source.videoHeight
      : "naturalHeight" in source && source.naturalHeight
        ? source.naturalHeight
        : "height" in source
          ? Number(source.height)
          : height

  const scale = Math.max(width / sw, height / sh)
  const dw = sw * scale
  const dh = sh * scale
  const dx = (width - dw) / 2
  const dy = (height - dh) / 2

  ctx.save()
  if (mirror) {
    ctx.translate(width, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(source, dx, dy, dw, dh)
  ctx.restore()
}

export function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  landmarks: Landmark[],
  width: number,
  height: number,
) {
  if (landmarks.length < 21) return

  ctx.save()
  ctx.lineWidth = 3
  ctx.strokeStyle = "rgba(125, 211, 252, 0.95)"
  ctx.fillStyle = "rgba(251, 191, 36, 0.95)"

  for (const [a, b] of HAND_CONNECTIONS) {
    const pa = landmarks[a]
    const pb = landmarks[b]
    ctx.beginPath()
    ctx.moveTo(pa.x * width, pa.y * height)
    ctx.lineTo(pb.x * width, pb.y * height)
    ctx.stroke()
  }

  landmarks.forEach((point, index) => {
    ctx.beginPath()
    ctx.arc(point.x * width, point.y * height, index === 8 || index === 4 ? 6 : 4, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.restore()
}

export function fitCanvas(canvas: HTMLCanvasElement) {
  const rect = canvas.getBoundingClientRect()
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const width = Math.max(1, Math.floor(rect.width * dpr))
  const height = Math.max(1, Math.floor(rect.height * dpr))
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  const ctx = canvas.getContext("2d")
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  return { ctx, width: rect.width, height: rect.height }
}
