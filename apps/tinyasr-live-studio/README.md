# TinyASR Live Studio

On-device speech studio powered by [TinyASR](https://github.com/dkaraush/tinyasr) WebAssembly. Audio stays in the browser.

## Run

```bash
cd apps/tinyasr-live-studio
bun install
bun run dev
```

Then open the local Vite URL. The first transcription downloads a ~32 MB language model and caches it in IndexedDB.

## What it does

- Record from the microphone, upload WAV/MP3/M4A/WebM, or play bundled English and Chinese samples
- Show a live waveform and a word-timestamp transcript; click a word to seek
- Export `.txt` and `.srt`
- Read-along highlighting for English, Chinese, and Spanish practice scripts
- Keep recent sessions in `localStorage`

No API keys, no backend, no cloud transcription.
