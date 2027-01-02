export type OcrLanguage = "eng" | "chi_sim" | "eng+chi_sim"

export type BoxKind = "word" | "line"

export interface BBox {
  x0: number
  y0: number
  x1: number
  y1: number
}

export interface OcrBox {
  id: string
  kind: BoxKind
  text: string
  confidence: number
  bbox: BBox
}

export interface OcrResult {
  text: string
  confidence: number
  words: OcrBox[]
  lines: OcrBox[]
  imageWidth: number
  imageHeight: number
}

export interface RecentScan {
  id: string
  name: string
  createdAt: number
  language: OcrLanguage
  text: string
  confidence: number
  imageDataUrl: string
  words: OcrBox[]
  lines: OcrBox[]
  imageWidth: number
  imageHeight: number
}

export const LANGUAGE_OPTIONS: { value: OcrLanguage; label: string }[] = [
  { value: "eng", label: "English (eng)" },
  { value: "chi_sim", label: "Simplified Chinese (chi_sim)" },
  { value: "eng+chi_sim", label: "Combined (eng+chi_sim)" },
]

export const SAMPLE_DOCS = [
  {
    id: "english",
    name: "English shipping invoice",
    src: "/samples/english-invoice.png",
    language: "eng" as OcrLanguage,
  },
  {
    id: "chinese",
    name: "Chinese packing receipt",
    src: "/samples/chinese-receipt.png",
    language: "chi_sim" as OcrLanguage,
  },
]
