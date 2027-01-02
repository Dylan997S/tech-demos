import { cpSync, createReadStream, existsSync, mkdirSync, statSync } from "node:fs"
import { dirname, extname, join, normalize, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"

const rootDir = dirname(fileURLToPath(import.meta.url))
const fontsRoot = resolve(
  rootDir,
  "node_modules/@excalidraw/excalidraw/dist/prod/fonts",
)

const FONT_MIME: Record<string, string> = {
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
}

function safeFontPath(urlPath: string): string | null {
  const relative = decodeURIComponent(urlPath.split("?")[0] ?? "")
  const resolved = normalize(join(fontsRoot, relative))
  const rootWithSep = fontsRoot.endsWith(sep) ? fontsRoot : `${fontsRoot}${sep}`
  if (resolved !== fontsRoot && !resolved.startsWith(rootWithSep)) {
    return null
  }
  return resolved
}

function excalidrawFontsPlugin(): Plugin {
  return {
    name: "excalidraw-self-hosted-fonts",
    configureServer(server) {
      server.middlewares.use("/fonts", (req, res, next) => {
        const filePath = safeFontPath(req.url ?? "")
        if (!filePath || !existsSync(filePath) || !statSync(filePath).isFile()) {
          next()
          return
        }
        res.setHeader(
          "Content-Type",
          FONT_MIME[extname(filePath)] ?? "application/octet-stream",
        )
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable")
        createReadStream(filePath).pipe(res)
      })
    },
    configurePreviewServer(server) {
      server.middlewares.use("/fonts", (req, res, next) => {
        const previewRoot = resolve(rootDir, "dist/fonts")
        const relative = decodeURIComponent((req.url ?? "").split("?")[0] ?? "")
        const filePath = normalize(join(previewRoot, relative))
        const rootWithSep = previewRoot.endsWith(sep)
          ? previewRoot
          : `${previewRoot}${sep}`
        if (
          (filePath !== previewRoot && !filePath.startsWith(rootWithSep)) ||
          !existsSync(filePath) ||
          !statSync(filePath).isFile()
        ) {
          next()
          return
        }
        res.setHeader(
          "Content-Type",
          FONT_MIME[extname(filePath)] ?? "application/octet-stream",
        )
        createReadStream(filePath).pipe(res)
      })
    },
    closeBundle() {
      if (!existsSync(fontsRoot)) {
        throw new Error(
          "Excalidraw fonts were not found. Run bun install before building.",
        )
      }
      const dest = resolve(rootDir, "dist/fonts")
      mkdirSync(dest, { recursive: true })
      cpSync(fontsRoot, dest, { recursive: true, dereference: true })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), excalidrawFontsPlugin()],
  resolve: {
    alias: {
      "@": resolve(rootDir, "./src"),
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
  },
})
