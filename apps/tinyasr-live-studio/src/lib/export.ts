import type { TinyWord } from "./tinyasr/types"

function stamp(seconds: number, srt: boolean) {
  const ms = Math.max(0, Math.round(seconds * 1000))
  const h = Math.floor(ms / 3600000)
  const m = Math.floor((ms % 3600000) / 60000)
  const s = Math.floor((ms % 60000) / 1000)
  const frac = ms % 1000
  const hh = String(h).padStart(2, "0")
  const mm = String(m).padStart(2, "0")
  const ss = String(s).padStart(2, "0")
  return srt ? `${hh}:${mm}:${ss},${String(frac).padStart(3, "0")}` : `${hh}:${mm}:${ss}.${String(frac).padStart(3, "0")}`
}

export function wordsToText(words: TinyWord[]) {
  return words
    .filter((w) => w.text !== "\n" && w.text !== "\n\n")
    .map((w, i) => (i && !w.join ? " " : "") + w.text)
    .join("")
    .replace(/[ \t]+\n/g, "\n")
    .trim()
}

export function wordsToSrt(words: TinyWord[]) {
  const spoken = words.filter((w) => w.text !== "\n" && w.text !== "\n\n")
  const cues: TinyWord[][] = []
  let current: TinyWord[] = []
  for (const word of spoken) {
    current.push(word)
    const last = current[current.length - 1]
    const endsSentence = /[.!?。？！]$/.test(word.text)
    const tooLong = current.length >= 10 || (last.end - current[0].start) >= 4
    if (endsSentence || tooLong) {
      cues.push(current)
      current = []
    }
  }
  if (current.length) cues.push(current)
  return cues
    .map((cue, i) => {
      const text = wordsToText(cue)
      return `${i + 1}\n${stamp(cue[0].start, true)} --> ${stamp(cue[cue.length - 1].end, true)}\n${text}\n`
    })
    .join("\n")
}

export function downloadText(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export { stamp }
