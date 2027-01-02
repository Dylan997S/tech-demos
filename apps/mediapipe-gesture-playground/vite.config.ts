import { copyFileSync, mkdirSync, readdirSync } from "node:fs"
import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"

function copyMediapipeWasm(): Plugin {
  const copy = () => {
    const from = path.resolve(import.meta.dirname, "node_modules/@mediapipe/tasks-vision/wasm")
    const to = path.resolve(import.meta.dirname, "public/mediapipe/wasm")
    mkdirSync(to, { recursive: true })
    for (const file of readdirSync(from)) {
      if (file.startsWith("vision_wasm")) {
        copyFileSync(path.join(from, file), path.join(to, file))
      }
    }
  }

  return {
    name: "copy-mediapipe-wasm",
    buildStart: copy,
    configureServer: copy,
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), copyMediapipeWasm()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
  },
})
