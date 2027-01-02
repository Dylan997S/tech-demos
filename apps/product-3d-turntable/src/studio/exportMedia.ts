import { FFmpeg } from "@ffmpeg/ffmpeg"
import { toBlobURL } from "@ffmpeg/util"
import coreURL from "@ffmpeg/core?url"
import wasmURL from "@ffmpeg/core/wasm?url"

const FRAME_COUNT = 36
const FRAME_RATE = 18

let ffmpegSingleton: FFmpeg | null = null
let ffmpegLoad: Promise<FFmpeg> | null = null

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Canvas capture failed"))
          return
        }
        resolve(blob)
      },
      type,
      quality,
    )
  })
}

async function blobToBytes(blob: Blob) {
  return new Uint8Array(await blob.arrayBuffer())
}

export async function exportPngSnapshot(canvas: HTMLCanvasElement) {
  const blob = await canvasToBlob(canvas, "image/png")
  downloadBlob(blob, "product-turntable.png")
  return blob
}

async function loadFfmpeg(onStatus?: (message: string) => void) {
  if (ffmpegSingleton?.loaded) return ffmpegSingleton
  if (!ffmpegLoad) {
    ffmpegLoad = (async () => {
      onStatus?.("Loading single-threaded encoder…")
      const ffmpeg = new FFmpeg()
      await ffmpeg.load({
        coreURL: await toBlobURL(coreURL, "text/javascript"),
        wasmURL: await toBlobURL(wasmURL, "application/wasm"),
      })
      ffmpegSingleton = ffmpeg
      return ffmpeg
    })()
  }
  return ffmpegLoad
}

function fileBytes(data: Uint8Array | string) {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  return copy
}

export type TurntableExportResult = {
  mp4: Blob
  gif: Blob
  mp4Url: string
  gifUrl: string
}

export async function exportTurntableVideo(options: {
  captureFrame: (index: number, total: number) => Promise<HTMLCanvasElement>
  onProgress: (value: number, label: string) => void
}): Promise<TurntableExportResult> {
  const { captureFrame, onProgress } = options
  const frames: Uint8Array[] = []

  for (let index = 0; index < FRAME_COUNT; index += 1) {
    onProgress(
      (index / FRAME_COUNT) * 0.42,
      `Capturing frame ${index + 1} of ${FRAME_COUNT}`,
    )
    const canvas = await captureFrame(index, FRAME_COUNT)
    const blob = await canvasToBlob(canvas, "image/png")
    frames.push(await blobToBytes(blob))
  }

  const ffmpeg = await loadFfmpeg((label) => onProgress(0.44, label))
  onProgress(0.48, "Encoding MP4…")

  for (let index = 0; index < frames.length; index += 1) {
    const name = `frame_${String(index).padStart(3, "0")}.png`
    await ffmpeg.writeFile(name, frames[index])
  }

  ffmpeg.on("progress", ({ progress }) => {
    onProgress(0.48 + Math.min(Math.max(progress, 0), 1) * 0.28, "Encoding MP4…")
  })

  const mp4Code = await ffmpeg.exec([
    "-framerate",
    String(FRAME_RATE),
    "-i",
    "frame_%03d.png",
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    "turntable.mp4",
  ])
  if (mp4Code !== 0) {
    throw new Error("MP4 encode failed")
  }

  onProgress(0.78, "Encoding GIF…")
  const gifCode = await ffmpeg.exec([
    "-framerate",
    String(FRAME_RATE),
    "-i",
    "frame_%03d.png",
    "-vf",
    "fps=12,scale=480:-1:flags=lanczos,split[s0][s1];[s0]palettegen=stats_mode=diff[p];[s1][p]paletteuse=dither=bayer",
    "turntable.gif",
  ])
  if (gifCode !== 0) {
    throw new Error("GIF encode failed")
  }

  const mp4Bytes = fileBytes(await ffmpeg.readFile("turntable.mp4"))
  const gifBytes = fileBytes(await ffmpeg.readFile("turntable.gif"))
  const mp4 = new Blob([mp4Bytes], { type: "video/mp4" })
  const gif = new Blob([gifBytes], { type: "image/gif" })

  for (let index = 0; index < frames.length; index += 1) {
    await ffmpeg.deleteFile(`frame_${String(index).padStart(3, "0")}.png`)
  }
  await ffmpeg.deleteFile("turntable.mp4")
  await ffmpeg.deleteFile("turntable.gif")

  onProgress(1, "Export ready")
  return {
    mp4,
    gif,
    mp4Url: URL.createObjectURL(mp4),
    gifUrl: URL.createObjectURL(gif),
  }
}

export function downloadExport(blob: Blob, filename: string) {
  downloadBlob(blob, filename)
}

export { FRAME_COUNT }
