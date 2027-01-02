import fs from "node:fs"
import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"

const CORE_FILES = [
  "tesseract-core.wasm.js",
  "tesseract-core.wasm",
  "tesseract-core-simd.wasm.js",
  "tesseract-core-simd.wasm",
  "tesseract-core-lstm.wasm.js",
  "tesseract-core-lstm.wasm",
  "tesseract-core-simd-lstm.wasm.js",
  "tesseract-core-simd-lstm.wasm",
  "tesseract-core-relaxedsimd.wasm.js",
  "tesseract-core-relaxedsimd.wasm",
  "tesseract-core-relaxedsimd-lstm.wasm.js",
  "tesseract-core-relaxedsimd-lstm.wasm",
]

function contentType(file: string): string {
  if (file.endsWith(".js")) return "application/javascript"
  if (file.endsWith(".wasm")) return "application/wasm"
  if (file.endsWith(".gz")) return "application/gzip"
  return "application/octet-stream"
}

function tesseractAssets(): Plugin {
  const root = process.cwd()
  const coreDir = path.join(root, "node_modules/tesseract.js-core")
  const workerFile = path.join(root, "node_modules/tesseract.js/dist/worker.min.js")

  const resolveLocal = (url: string): string | undefined => {
    if (url === "/tesseract/worker.min.js") return workerFile
    if (url.startsWith("/tesseract/core/")) {
      const name = path.basename(url)
      if (!CORE_FILES.includes(name)) return undefined
      return path.join(coreDir, name)
    }
    return undefined
  }

  return {
    name: "local-tesseract-assets",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const url = decodeURIComponent((request.url ?? "").split("?")[0] ?? "")
        const resolved = resolveLocal(url)
        if (!resolved || !fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
          next()
          return
        }
        response.writeHead(200, { "Content-Type": contentType(resolved) })
        response.end(fs.readFileSync(resolved))
      })
    },
    configurePreviewServer(server) {
      server.middlewares.use((request, response, next) => {
        const url = decodeURIComponent((request.url ?? "").split("?")[0] ?? "")
        const resolved = resolveLocal(url)
        if (!resolved || !fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
          next()
          return
        }
        response.writeHead(200, { "Content-Type": contentType(resolved) })
        response.end(fs.readFileSync(resolved))
      })
    },
    closeBundle() {
      const out = path.join(root, "dist/tesseract")
      fs.mkdirSync(path.join(out, "core"), { recursive: true })
      fs.copyFileSync(workerFile, path.join(out, "worker.min.js"))
      for (const name of CORE_FILES) {
        fs.copyFileSync(path.join(coreDir, name), path.join(out, "core", name))
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), tesseractAssets()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
})
