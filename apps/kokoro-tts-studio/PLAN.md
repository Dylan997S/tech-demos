# Kokoro TTS Studio — MVP Plan

## Goal

Ship a single-user, in-browser voiceover studio that loads Kokoro 82M locally and turns typed scripts into playable, downloadable WAV clips with no API keys or backend.

## MVP scope

**In**
- Local Vite + React UI: script editor, Kokoro voice picker, speed slider, Generate / Play / Download WAV
- 3–4 preset scripts (product intro, short story, narration, multi-voice English demo)
- Real waveform player, generation time / RTF stats, clip history in IndexedDB
- Model download progress bar and `hf-mirror.com` toggle for mainland China
- WebGPU when available, WASM fallback; quantized `q8` (WASM) / `fp32` (WebGPU)

**Out**
- Accounts, sharing, cloud storage, payments
- Server-side synthesis or API keys
- Multi-track editing, SSML, batch jobs, voice cloning
- Production Chinese TTS (official `kokoro-js` has no Mandarin phonemizer; optional experimental switcher only)

## Vertical slices

1. **Load the model** — progress UI, device/dtype choice, mirror toggle, ready state
2. **Speak a script** — generate from editor + voice + speed, play audio, download WAV
3. **Inspect the take** — waveform, duration, generation time, RTF
4. **Reuse work** — presets fill the editor; history restores prior clips locally

## Stack

| Choice | Rationale |
| --- | --- |
| Vite + React + TypeScript | Fast local demo, typed UI, zero backend |
| Bun | Matches repo install/dev commands |
| shadcn/ui (Nova / neutral) | Minimal studio chrome without custom design system |
| `kokoro-js` | Official Kokoro 82M browser runtime on Transformers.js / ONNX |
| IndexedDB | Persist generated clips across reloads without a server |
| Canvas waveform | Real peaks from the generated PCM, not a fake visualizer |

## Deferred

- Streaming sentence-by-sentence playback
- Full Mandarin via a Chinese-capable Kokoro fork
- Offline PWA cache of the ONNX weights
- Timeline editing, loudness normalize, MP3 export
