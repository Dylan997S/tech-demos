export type Preset = {
  id: string
  title: string
  description: string
  voice: string
  text: string
  language: "en" | "zh"
}

export const PRESETS: Preset[] = [
  {
    id: "product-intro",
    title: "Product intro",
    description: "English · Heart",
    voice: "af_heart",
    language: "en",
    text: "Meet Lumen, a pocket studio for spoken drafts. Paste a script, pick a voice, and hear the take in seconds. Everything runs locally in your browser, so the words stay on your machine.",
  },
  {
    id: "short-story",
    title: "Short story",
    description: "English · Emma",
    voice: "bf_emma",
    language: "en",
    text: "The last train left the platform with a sigh of warm air. Mara stood under the clock, holding a paper boat folded from yesterday's timetable. When the rain started, she set the boat in a puddle and watched it drift toward the empty tracks, carrying a wish she had not said out loud.",
  },
  {
    id: "narration",
    title: "Studio narration",
    description: "English · Michael",
    voice: "am_michael",
    language: "en",
    text: "In tonight's field note, we follow a quiet coastline after dusk. The tide pulls back, the gulls settle, and the only remaining sound is a single lamp ticking in the wind. Stay with the recording until the light returns.",
  },
  {
    id: "multi-voice",
    title: "Multi-voice demo",
    description: "English · Bella",
    voice: "af_bella",
    language: "en",
    text: "This studio ships with American and British Kokoro voices. Try Heart for a warm read, George for a lower register, or Fable for a storyteller cadence. Switch voices between takes and keep every clip in local history.",
  },
  {
    id: "chinese-sample",
    title: "Chinese sample",
    description: "Experimental · needs zh model",
    voice: "af_heart",
    language: "zh",
    text: "欢迎使用本地语音工作室。这段中文示例用于检查 Kokoro 中文模型是否能在浏览器里干净运行。若官方 kokoro-js 无法完成音素转换，请改回英文预设继续试听。",
  },
]
