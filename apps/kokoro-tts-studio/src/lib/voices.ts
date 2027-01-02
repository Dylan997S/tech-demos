export type VoiceOption = {
  id: string
  name: string
  language: string
  gender: string
  grade: string
}

export const VOICES: VoiceOption[] = [
  { id: "af_heart", name: "Heart", language: "en-us", gender: "Female", grade: "A" },
  { id: "af_bella", name: "Bella", language: "en-us", gender: "Female", grade: "A-" },
  { id: "af_nicole", name: "Nicole", language: "en-us", gender: "Female", grade: "B-" },
  { id: "af_sarah", name: "Sarah", language: "en-us", gender: "Female", grade: "C+" },
  { id: "af_sky", name: "Sky", language: "en-us", gender: "Female", grade: "C-" },
  { id: "am_michael", name: "Michael", language: "en-us", gender: "Male", grade: "C+" },
  { id: "am_fenrir", name: "Fenrir", language: "en-us", gender: "Male", grade: "C+" },
  { id: "am_puck", name: "Puck", language: "en-us", gender: "Male", grade: "C+" },
  { id: "am_adam", name: "Adam", language: "en-us", gender: "Male", grade: "F+" },
  { id: "bf_emma", name: "Emma", language: "en-gb", gender: "Female", grade: "B-" },
  { id: "bf_isabella", name: "Isabella", language: "en-gb", gender: "Female", grade: "C" },
  { id: "bm_george", name: "George", language: "en-gb", gender: "Male", grade: "C" },
  { id: "bm_fable", name: "Fable", language: "en-gb", gender: "Male", grade: "C" },
  { id: "bm_lewis", name: "Lewis", language: "en-gb", gender: "Male", grade: "D+" },
]

export function voiceLabel(id: string): string {
  const voice = VOICES.find((item) => item.id === id)
  if (!voice) return id
  const locale = voice.language === "en-gb" ? "UK" : "US"
  return `${voice.name} · ${locale} ${voice.gender}`
}
