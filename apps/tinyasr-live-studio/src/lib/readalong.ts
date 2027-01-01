import type { LangId, TinyWord } from "./tinyasr/types"

export const READALONG_PRESETS: Record<LangId, { label: string; text: string }> = {
  en: {
    label: "English",
    text: "The weather is clear today. Please open the window and sit down.",
  },
  "zh-Hans": {
    label: "中文",
    text: "今天天气很好。请打开窗户，然后坐下。",
  },
  es: {
    label: "Español",
    text: "Buenos días. Por favor abre la ventana y siéntate.",
  },
}

export type ScriptToken = {
  raw: string
  norm: string
}

function normalizeToken(text: string) {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "")
}

export function tokenizeScript(text: string, lang: LangId): ScriptToken[] {
  if (lang === "zh-Hans") {
    return [...text]
      .filter((ch) => /\S/.test(ch))
      .map((ch) => ({ raw: ch, norm: normalizeToken(ch) }))
      .filter((t) => t.raw)
  }
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((raw) => ({ raw, norm: normalizeToken(raw) }))
}

export function matchReadAlong(tokens: ScriptToken[], words: TinyWord[]): boolean[] {
  const matched = tokens.map(() => false)
  let cursor = 0
  for (const word of words) {
    const parts =
      word.text.length > 1 && /[\u4e00-\u9fff]/.test(word.text)
        ? [...word.text].map(normalizeToken).filter(Boolean)
        : [normalizeToken(word.text)].filter(Boolean)
    for (const part of parts) {
      for (let j = cursor; j < Math.min(tokens.length, cursor + 6); j++) {
        if (!tokens[j].norm) {
          matched[j] = true
          continue
        }
        if (tokens[j].norm === part || tokens[j].norm.includes(part) || part.includes(tokens[j].norm)) {
          matched[j] = true
          cursor = j + 1
          break
        }
      }
    }
  }
  tokens.forEach((token, i) => {
    if (!token.norm) matched[i] = true
  })
  return matched
}
