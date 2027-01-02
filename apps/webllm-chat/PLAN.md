# Local WebGPU LLM Chat & Copywriter — MVP Plan

## Goal
Ship a single-user browser demo that runs a small instruct LLM entirely on-device via WebGPU, so a shopper or writer can chat and generate copy with zero API keys, backend, or customer data.

## MVP scope
- One person, one browser tab, local models only.
- Model picker, download/compile progress, streaming chat, prompt presets, generation settings, local history, Markdown export, and a WebGPU capability banner.

## Explicit outs
- Accounts, sync, multi-user rooms, and server inference.
- Fine-tuning, RAG over real catalogs, and production CMS integrations.
- Mobile-native apps and paid model APIs.

## Vertical slices
1. **Boot & capability** — App shell loads; WebGPU is detected; missing WebGPU shows a clear banner while presets and UI remain inspectable.
2. **Load a model** — User picks a small default model, watches fetch + shader-compile progress, then sees tokens/sec after the first reply.
3. **Chat & copy** — User sends a message or taps a fictional copy preset; tokens stream into the transcript.
4. **Keep & reuse** — History persists in `localStorage`; user can clear cache, tweak temperature/max tokens, and export Markdown.

## Stack
- **Vite + React + TypeScript** — Fast local demo with a typed UI.
- **Bun** — Install and scripts, with `minimumReleaseAge` for supply-chain delay.
- **shadcn/ui (minimalist)** — Accessible primitives without a heavy design system.
- **`@mlc-ai/web-llm`** — In-browser WebGPU inference and cache APIs.
- **`localStorage`** — Conversation history with no backend.

## Deferred
- Multi-turn tool calling, vision models, and larger 3B+ checkpoints.
- IndexedDB conversation search and shareable prompt libraries.
- Offline service-worker packaging of model weights.
