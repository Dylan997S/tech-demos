import {
  exportToBlob,
  exportToSvg,
  loadFromBlob,
  serializeAsJSON,
} from "@excalidraw/excalidraw"
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types"
import type { AppState, BinaryFiles } from "@excalidraw/excalidraw/types"

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export function safeFilename(name: string): string {
  const trimmed = name.trim() || "sketchpad-board"
  return trimmed.replace(/[^\w.-]+/g, "-").replace(/-+/g, "-")
}

export async function exportBoardPng(
  elements: readonly ExcalidrawElement[],
  appState: AppState,
  files: BinaryFiles,
  name: string,
): Promise<void> {
  const blob = await exportToBlob({
    elements,
    appState: {
      ...appState,
      exportBackground: true,
      exportWithDarkMode: false,
    },
    files,
    mimeType: "image/png",
  })
  downloadBlob(blob, `${safeFilename(name)}.png`)
}

export async function exportBoardSvg(
  elements: readonly ExcalidrawElement[],
  appState: AppState,
  files: BinaryFiles,
  name: string,
): Promise<void> {
  const svg = await exportToSvg({
    elements,
    appState: {
      ...appState,
      exportBackground: true,
      exportWithDarkMode: false,
    },
    files,
  })
  const blob = new Blob([svg.outerHTML], { type: "image/svg+xml" })
  downloadBlob(blob, `${safeFilename(name)}.svg`)
}

export function exportBoardJson(
  elements: readonly ExcalidrawElement[],
  appState: AppState,
  files: BinaryFiles,
  name: string,
): void {
  const json = serializeAsJSON(elements, appState, files, "local")
  downloadBlob(
    new Blob([json], { type: "application/json" }),
    `${safeFilename(name)}.excalidraw`,
  )
}

export async function importExcalidrawFile(file: File) {
  return loadFromBlob(file, null, null)
}
