import { createWorker, type Worker } from "tesseract.js"
import type { BBox, OcrBox, OcrLanguage, OcrResult } from "@/lib/ocr-types"

interface TessPage {
  text: string
  confidence: number
  blocks: Array<{
    paragraphs: Array<{
      lines: Array<{
        text: string
        confidence: number
        bbox: BBox
        words: Array<{
          text: string
          confidence: number
          bbox: BBox
        }>
      }>
    }>
  }> | null
}

const TESSDATA = {
  workerPath: "/tesseract/worker.min.js",
  corePath: "/tesseract/core",
  langPath: "/tesseract/lang",
  workerBlobURL: false,
  gzip: true,
} as const

let worker: Worker | null = null
let workerLang: OcrLanguage | null = null

function flattenBoxes(page: TessPage): { words: OcrBox[]; lines: OcrBox[] } {
  const words: OcrBox[] = []
  const lines: OcrBox[] = []
  const blocks = page.blocks ?? []

  blocks.forEach((block, blockIndex) => {
    block.paragraphs.forEach((paragraph, paragraphIndex) => {
      paragraph.lines.forEach((line, lineIndex) => {
        const lineId = `l-${blockIndex}-${paragraphIndex}-${lineIndex}`
        lines.push({
          id: lineId,
          kind: "line",
          text: line.text.trim(),
          confidence: line.confidence,
          bbox: line.bbox,
        })
        line.words.forEach((word, wordIndex) => {
          const text = word.text.trim()
          if (!text) return
          words.push({
            id: `w-${blockIndex}-${paragraphIndex}-${lineIndex}-${wordIndex}`,
            kind: "word",
            text,
            confidence: word.confidence,
            bbox: word.bbox,
          })
        })
      })
    })
  })

  return { words, lines }
}

async function loadImageSize(src: string): Promise<{ width: number; height: number }> {
  const image = new Image()
  image.src = src
  await image.decode()
  return { width: image.naturalWidth, height: image.naturalHeight }
}

export async function getOcrWorker(
  language: OcrLanguage,
  logger: (status: string, progress: number) => void,
): Promise<Worker> {
  if (worker && workerLang === language) return worker
  if (worker) {
    await worker.terminate()
    worker = null
    workerLang = null
  }

  worker = await createWorker(language, 1, {
    ...TESSDATA,
    logger: (message) => {
      logger(message.status, message.progress)
    },
  })
  workerLang = language
  return worker
}

export async function recognizeImage(
  imageSrc: string,
  language: OcrLanguage,
  logger: (status: string, progress: number) => void,
): Promise<OcrResult> {
  const active = await getOcrWorker(language, logger)
  const [{ data }, size] = await Promise.all([
    active.recognize(imageSrc, {}, { text: true, blocks: true }),
    loadImageSize(imageSrc),
  ])
  const { words, lines } = flattenBoxes(data)
  return {
    text: data.text.replace(/\s+$/g, ""),
    confidence: data.confidence,
    words,
    lines,
    imageWidth: size.width,
    imageHeight: size.height,
  }
}

export function scaleBox(bbox: BBox, imageWidth: number, imageHeight: number) {
  return {
    left: `${(bbox.x0 / imageWidth) * 100}%`,
    top: `${(bbox.y0 / imageHeight) * 100}%`,
    width: `${((bbox.x1 - bbox.x0) / imageWidth) * 100}%`,
    height: `${((bbox.y1 - bbox.y0) / imageHeight) * 100}%`,
  }
}
