# TinyASR Live Studio

## Goal

A single person can record, upload, or play a sample clip in the browser and get an on-device TinyASR transcript with word timestamps, without sending audio to a server.

## Single-user MVP

One local user, one browser tab, speech stays on the device.

**In scope**

- Microphone recording, local file upload (WAV/MP3/M4A/WebM), and bundled English/Chinese sample clips
- Live waveform plus a word-timestamp transcript; click a word to seek and play from that moment
- Export `.txt` and `.srt`
- Read-along highlighting against English, Chinese, and Spanish practice scripts
- Session history in `localStorage`
- Model download/load progress, cache feedback, and clear error states

**Explicit outs**

- no auth
- no cloud transcription
- no translation
- no backend
- no accounts, sharing, or multi-user sync

## Vertical slices

1. User opens the studio, sees TinyASR WASM boot, and can watch model download or cache status.
2. User plays a bundled sample (or uploads a file / records the mic) and sees a live waveform.
3. User reads a transcript whose words carry timestamps; clicking a word seeks and plays from that time.
4. User exports the current transcript as `.txt` and `.srt`.
5. User opens Read-Along, picks or pastes a practice script, speaks or plays audio, and sees matched words highlight.
6. User reloads the page and reopens a past session from local history.

## Scaffold

- `bunx create-vite` with the React + TypeScript template, skipping the generator install
- `bunfig.toml` with `minimumReleaseAge = 259200` before `bun install`
- `shadcn/ui` initialized with the minimalist Nova preset; add only needed components

## Stack

- **Bun** — install, scripts, and local runtime in one tool
- **Vite + React + TypeScript** — standalone SPA with typed studio state
- **shadcn/ui (Nova / minimalist)** — compact accessible controls without a custom design system
- **TinyASR WebAssembly** — real in-browser transcription with word timestamps, no API keys

## Deferred

- Cloudflare Pages preview deploys
- Multi-model switching across the full TinyASR language catalog
- Custom vocabulary / context biasing
