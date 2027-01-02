import type { AppState, BinaryFiles } from "@excalidraw/excalidraw/types"
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types"
import { createTemplateElements, templateBoardName } from "@/lib/templates"
import {
  STORAGE_KEY,
  type BoardRecord,
  type SketchpadStore,
  type TemplateId,
} from "@/lib/types"

export function createId(): string {
  return crypto.randomUUID()
}

export function persistableAppState(appState: AppState): Partial<AppState> {
  return {
    viewBackgroundColor: appState.viewBackgroundColor,
    currentItemFontFamily: appState.currentItemFontFamily,
    currentItemStrokeColor: appState.currentItemStrokeColor,
    currentItemBackgroundColor: appState.currentItemBackgroundColor,
    gridSize: appState.gridSize,
    theme: appState.theme,
    name: appState.name,
    scrollX: appState.scrollX,
    scrollY: appState.scrollY,
    zoom: appState.zoom,
  }
}

export function createBoard(
  name: string,
  elements: ExcalidrawElement[] = [],
  appState: Partial<AppState> = {},
  files: BinaryFiles = {},
): BoardRecord {
  return {
    id: createId(),
    name,
    updatedAt: Date.now(),
    elements,
    appState: {
      viewBackgroundColor: "#ffffff",
      ...appState,
      name,
    },
    files,
  }
}

export function createBoardFromTemplate(templateId: TemplateId): BoardRecord {
  return createBoard(
    templateBoardName(templateId),
    createTemplateElements(templateId),
  )
}

export function createDefaultStore(): SketchpadStore {
  const board = createBoardFromTemplate("architecture")
  return {
    version: 1,
    activeBoardId: board.id,
    boards: [board],
  }
}

export function loadStore(): SketchpadStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const store = createDefaultStore()
      saveStore(store)
      return store
    }
    const parsed = JSON.parse(raw) as SketchpadStore
    if (
      parsed?.version !== 1 ||
      !Array.isArray(parsed.boards) ||
      parsed.boards.length === 0
    ) {
      const store = createDefaultStore()
      saveStore(store)
      return store
    }
    const activeExists = parsed.boards.some(
      (board) => board.id === parsed.activeBoardId,
    )
    return {
      ...parsed,
      activeBoardId: activeExists ? parsed.activeBoardId : parsed.boards[0].id,
    }
  } catch {
    const store = createDefaultStore()
    saveStore(store)
    return store
  }
}

export function saveStore(store: SketchpadStore): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
}

export function cloneBoard(board: BoardRecord, name: string): BoardRecord {
  return {
    ...structuredClone(board),
    id: createId(),
    name,
    updatedAt: Date.now(),
    appState: {
      ...board.appState,
      name,
    },
  }
}
