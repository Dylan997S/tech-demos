import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types"
import type { AppState, BinaryFiles } from "@excalidraw/excalidraw/types"

export type TemplateId = "architecture" | "wireframe" | "mindmap" | "blank"

export type BoardRecord = {
  id: string
  name: string
  updatedAt: number
  elements: ExcalidrawElement[]
  appState: Partial<AppState>
  files: BinaryFiles
}

export type SketchpadStore = {
  version: 1
  activeBoardId: string
  boards: BoardRecord[]
}

export const STORAGE_KEY = "excalidraw-sketchpad:v1"

export const TEMPLATES: {
  id: TemplateId
  name: string
  description: string
}[] = [
  {
    id: "architecture",
    name: "Local-First Web App Architecture",
    description: "Hand-drawn system map for an offline-capable app",
  },
  {
    id: "wireframe",
    name: "Product Wireframe",
    description: "Landing page blocks for a product sketch",
  },
  {
    id: "mindmap",
    name: "Mind Map",
    description: "Center idea with four sketch branches",
  },
  {
    id: "blank",
    name: "Blank Board",
    description: "Empty canvas ready to draw",
  },
]
