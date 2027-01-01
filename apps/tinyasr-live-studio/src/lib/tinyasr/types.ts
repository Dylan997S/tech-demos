export type TinyWord = {
  text: string
  start: number
  end: number
  join?: boolean
}

export type TinyEvent =
  | { type: "commit"; words: TinyWord[] }
  | { type: "replace"; words: TinyWord[] }
  | { type: "partial"; open: TinyWord[]; tail: TinyWord[] }
  | { type: "eou"; at: number; p: number }

export type LangId = "en" | "zh-Hans" | "es"

export type ModelSpec = {
  id: LangId
  label: string
  file: string
  lang: string
  mb: number
}

export const MODELS: ModelSpec[] = [
  { id: "en", label: "English", file: "en-ru-uk.tzf", lang: "en", mb: 33.4 },
  { id: "zh-Hans", label: "Chinese", file: "zh.tzf", lang: "zh-Hans", mb: 37.2 },
  { id: "es", label: "Spanish", file: "en-es-it-pt.tzf", lang: "es", mb: 32.2 },
]

export const MODEL_CDN = "https://dkaraush.github.io/tinyasr/models/"
export const MODEL_CDN_FALLBACK =
  "https://raw.githubusercontent.com/dkaraush/tinyasr/main/models/"

export type SessionRecord = {
  id: string
  title: string
  createdAt: number
  lang: LangId
  words: TinyWord[]
  transcript: string
  duration: number
  audioDataUrl?: string
}
