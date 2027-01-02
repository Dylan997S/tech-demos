# Kokoro TTS Studio

A single-user, in-browser voiceover studio. Kokoro 82M runs locally with `kokoro-js` (Transformers.js / ONNX). No API keys and no backend.

## Run

```bash
cd apps/kokoro-tts-studio && bun install && bun run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`).

## What you can do

- Load Kokoro with a download progress bar
- Toggle `hf-mirror.com` if Hugging Face is slow or blocked
- Pick an English voice, set speed, and generate from a preset or your own script
- Play the take on a real waveform, inspect duration / generation time / RTF
- Download a WAV and reopen earlier clips from local IndexedDB history

Chinese synthesis is offered only as an experimental model switcher. Official `kokoro-js` does not include Mandarin phonemes or Chinese voices, so the English presets are the supported path.

## Build

```bash
cd apps/kokoro-tts-studio && bun run build
```
