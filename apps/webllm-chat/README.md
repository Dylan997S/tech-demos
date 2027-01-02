# Local WebGPU LLM Chat & Copywriter

Single-user browser demo that runs a small instruct model on-device with [WebLLM](https://github.com/mlc-ai/web-llm). No API keys, no backend, and no customer data.

## Run

```bash
cd apps/webllm-chat && bun install && bun run dev
```

Then open the printed local URL in a WebGPU-capable browser (Chrome or Edge recommended).

## What you can do

- Pick SmolLM2 360M (default), Qwen2.5 0.5B, or Llama 3.2 1B
- Watch download and shader-compile progress, then read tokens/sec after a reply
- Use fictional copy presets, stream a chat, and adjust temperature / max tokens
- Keep history in `localStorage`, export Markdown, and clear the model cache

If the browser lacks WebGPU, the app shows a clear banner and still lets you inspect presets and the rest of the UI.

## Build

```bash
cd apps/webllm-chat && bun run build
```
