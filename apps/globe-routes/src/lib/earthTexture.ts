import { DESTINATIONS, HUB, type GlobeStyle } from "@/data/shipments"
import { forEachPolygon, type CountryCollection, type CountryFeature } from "@/lib/geo"

const WIDTH = 2048
const HEIGHT = 1024

const CITY_LIGHTS: Array<[number, number]> = [
  [HUB.lng, HUB.lat],
  ...DESTINATIONS.map((item) => [item.lng, item.lat] as [number, number]),
  [139.6917, 35.6895],
  [121.4737, 31.2304],
  [77.209, 28.6139],
  [55.2708, 25.2048],
  [31.2357, 30.0444],
  [28.9784, 41.0082],
  [103.8198, 1.3521],
  [106.8456, -6.2088],
]

export function solidGlobeTexture(style: GlobeStyle): string {
  const canvas = document.createElement("canvas")
  canvas.width = 8
  canvas.height = 4
  const ctx = canvas.getContext("2d")
  if (!ctx) return ""
  ctx.fillStyle = oceanColor(style)
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  return canvas.toDataURL("image/png")
}

export function renderEarthTexture(
  countries: CountryCollection | null,
  style: GlobeStyle,
): string {
  const canvas = document.createElement("canvas")
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext("2d")
  if (!ctx) return solidGlobeTexture(style)

  paintOcean(ctx, style)

  if (countries) {
    for (const feature of countries.features) {
      paintCountry(ctx, feature, style)
    }
  } else {
    paintFallbackContinents(ctx, style)
  }

  if (style === "night") {
    paintCityLights(ctx)
  }

  if (style === "day") {
    paintDayShade(ctx)
  }

  return canvas.toDataURL("image/png")
}

export function renderStarfield(): string {
  const canvas = document.createElement("canvas")
  canvas.width = 2048
  canvas.height = 1024
  const ctx = canvas.getContext("2d")
  if (!ctx) return ""
  ctx.fillStyle = "#05070d"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  for (let i = 0; i < 900; i += 1) {
    const x = hash(i * 17.13) * canvas.width
    const y = hash(i * 91.7) * canvas.height
    const r = hash(i * 3.1) * 1.4 + 0.2
    const alpha = 0.25 + hash(i * 8.8) * 0.75
    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  return canvas.toDataURL("image/png")
}

function paintOcean(ctx: CanvasRenderingContext2D, style: GlobeStyle) {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT)
  if (style === "day") {
    gradient.addColorStop(0, "#7eb6d9")
    gradient.addColorStop(0.5, "#1d6fa5")
    gradient.addColorStop(1, "#7eb6d9")
  } else if (style === "night") {
    gradient.addColorStop(0, "#163554")
    gradient.addColorStop(0.5, "#0d243c")
    gradient.addColorStop(1, "#163554")
  } else {
    gradient.addColorStop(0, "#f4f1ea")
    gradient.addColorStop(1, "#ebe6dc")
  }
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
}

function paintCountry(
  ctx: CanvasRenderingContext2D,
  feature: CountryFeature,
  style: GlobeStyle,
) {
  ctx.beginPath()
  forEachPolygon(feature, (polygon) => {
    for (const ring of polygon) {
      traceRing(ctx, ring)
    }
  })
  ctx.fillStyle = landColor(style, feature)
  ctx.fill("evenodd")
  ctx.lineWidth = style === "vector" ? 1.4 : 0.8
  ctx.strokeStyle = strokeColor(style)
  ctx.stroke()
}

function traceRing(ctx: CanvasRenderingContext2D, ring: number[][]) {
  let started = false
  let prevX = 0
  for (const coord of ring) {
    const lng = coord[0]
    const lat = coord[1]
    if (typeof lng !== "number" || typeof lat !== "number") continue
    const [x, y] = project(lng, lat)
    if (!started) {
      ctx.moveTo(x, y)
      started = true
      prevX = x
      continue
    }
    if (Math.abs(x - prevX) > WIDTH / 2) {
      ctx.moveTo(x, y)
    } else {
      ctx.lineTo(x, y)
    }
    prevX = x
  }
  ctx.closePath()
}

function paintFallbackContinents(ctx: CanvasRenderingContext2D, style: GlobeStyle) {
  const blobs: Array<[number, number, number, number]> = [
    [-100, 45, 38, 22],
    [-60, -10, 18, 28],
    [15, 10, 22, 28],
    [20, 52, 28, 14],
    [90, 40, 40, 22],
    [135, -25, 18, 12],
  ]
  ctx.fillStyle = style === "night" ? "#163024" : style === "vector" ? "#d9d3c5" : "#3f8f4a"
  for (const [lng, lat, rx, ry] of blobs) {
    const [x, y] = project(lng, lat)
    ctx.beginPath()
    ctx.ellipse(x, y, (rx / 360) * WIDTH, (ry / 180) * HEIGHT, 0, 0, Math.PI * 2)
    ctx.fill()
  }
}

function paintCityLights(ctx: CanvasRenderingContext2D) {
  for (const [lng, lat] of CITY_LIGHTS) {
    const [x, y] = project(lng, lat)
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 16)
    glow.addColorStop(0, "rgba(255, 230, 150, 1)")
    glow.addColorStop(0.35, "rgba(255, 186, 72, 0.55)")
    glow.addColorStop(1, "rgba(255, 176, 64, 0)")
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(x, y, 16, 0, Math.PI * 2)
    ctx.fill()
  }
}

function paintDayShade(ctx: CanvasRenderingContext2D) {
  const shade = ctx.createLinearGradient(0, 0, WIDTH, 0)
  shade.addColorStop(0, "rgba(8, 20, 40, 0.18)")
  shade.addColorStop(0.45, "rgba(255, 255, 255, 0)")
  shade.addColorStop(1, "rgba(8, 20, 40, 0.22)")
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
}

function landColor(style: GlobeStyle, feature: CountryFeature): string {
  const name = feature.properties.ADMIN || feature.properties.NAME || ""
  const tint = hash(name.length * 13 + name.charCodeAt(0)) 
  if (style === "night") {
    return tint > 0.5 ? "#3f8f68" : "#34785a"
  }
  if (style === "vector") {
    return tint > 0.5 ? "#ddd6c8" : "#d3ccbe"
  }
  if (Math.abs(centroidLat(feature)) > 66) return "#e8eef2"
  return tint > 0.66 ? "#4c9a4a" : tint > 0.33 ? "#3f8b45" : "#6aa34a"
}

function strokeColor(style: GlobeStyle): string {
  if (style === "vector") return "rgba(70, 64, 54, 0.7)"
  if (style === "night") return "rgba(150, 210, 180, 0.45)"
  return "rgba(20, 50, 30, 0.28)"
}

function oceanColor(style: GlobeStyle): string {
  if (style === "night") return "#0d243c"
  if (style === "vector") return "#f4f1ea"
  return "#1d6fa5"
}

function centroidLat(feature: CountryFeature): number {
  let sum = 0
  let count = 0
  forEachPolygon(feature, (polygon) => {
    for (const coord of polygon[0] ?? []) {
      if (typeof coord[1] === "number") {
        sum += coord[1]
        count += 1
      }
    }
  })
  return count ? sum / count : 0
}

function project(lng: number, lat: number): [number, number] {
  return [((lng + 180) / 360) * WIDTH, ((90 - lat) / 180) * HEIGHT]
}

function hash(value: number): number {
  const x = Math.sin(value * 12.9898) * 43758.5453
  return x - Math.floor(x)
}
