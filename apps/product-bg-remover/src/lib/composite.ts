export type BackdropMode = "transparent" | "white" | "studio" | "custom"

export type StudioGradientId = "ivory" | "mist" | "sand" | "blush"

export type StudioGradient = {
  id: StudioGradientId
  label: string
  from: string
  to: string
}

export const STUDIO_GRADIENTS: StudioGradient[] = [
  { id: "ivory", label: "Ivory", from: "#f7f1e8", to: "#e7dccb" },
  { id: "mist", label: "Mist", from: "#eef3f6", to: "#d5dee6" },
  { id: "sand", label: "Sand", from: "#f3ead7", to: "#e0c9a0" },
  { id: "blush", label: "Blush", from: "#f8ece8", to: "#e8cfc8" },
]

export type CompositeOptions = {
  cutoutUrl: string
  backdrop: BackdropMode
  customColor: string
  studioGradient: StudioGradientId
  padding: boolean
  shadow: boolean
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error("Could not load image for compositing."))
    image.src = src
  })
}

function paintBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: CompositeOptions,
) {
  if (options.backdrop === "transparent") {
    ctx.clearRect(0, 0, width, height)
    return
  }

  if (options.backdrop === "white") {
    ctx.fillStyle = "#FFFFFF"
    ctx.fillRect(0, 0, width, height)
    return
  }

  if (options.backdrop === "custom") {
    ctx.fillStyle = options.customColor
    ctx.fillRect(0, 0, width, height)
    return
  }

  const gradient = STUDIO_GRADIENTS.find((item) => item.id === options.studioGradient)
    ?? STUDIO_GRADIENTS[0]
  const fill = ctx.createLinearGradient(0, 0, 0, height)
  fill.addColorStop(0, gradient.from)
  fill.addColorStop(1, gradient.to)
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, width, height)
}

export async function compositeCutout(options: CompositeOptions): Promise<Blob> {
  const image = await loadImage(options.cutoutUrl)
  const pad = options.padding
    ? Math.max(32, Math.round(Math.min(image.width, image.height) * 0.1))
    : 0
  const canvas = document.createElement("canvas")
  canvas.width = image.width + pad * 2
  canvas.height = image.height + pad * 2
  const ctx = canvas.getContext("2d")
  if (!ctx) {
    throw new Error("Canvas is not available in this browser.")
  }

  paintBackdrop(ctx, canvas.width, canvas.height, options)

  if (options.shadow) {
    ctx.save()
    ctx.shadowColor = "rgba(28, 22, 18, 0.28)"
    ctx.shadowBlur = Math.max(18, Math.round(Math.min(image.width, image.height) * 0.04))
    ctx.shadowOffsetY = Math.max(10, Math.round(image.height * 0.025))
    ctx.drawImage(image, pad, pad)
    ctx.restore()
  }

  ctx.drawImage(image, pad, pad)

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/png")
  })
  if (!blob) {
    throw new Error("Could not export a PNG.")
  }
  return blob
}
