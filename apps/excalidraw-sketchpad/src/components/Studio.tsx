import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Excalidraw, MainMenu } from "@excalidraw/excalidraw"
import "@excalidraw/excalidraw/index.css"
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types"
import type {
  AppState,
  BinaryFiles,
  ExcalidrawImperativeAPI,
} from "@excalidraw/excalidraw/types"
import {
  Copy,
  DownloadSimple,
  FileArrowUp,
  FloppyDisk,
  PencilSimple,
  Plus,
  Trash,
} from "@phosphor-icons/react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  exportBoardJson,
  exportBoardPng,
  exportBoardSvg,
  importExcalidrawFile,
} from "@/lib/files"
import {
  cloneBoard,
  createBoard,
  createBoardFromTemplate,
  loadStore,
  persistableAppState,
  saveStore,
} from "@/lib/storage"
import { loadHandDrawnFonts } from "@/lib/fonts"
import {
  TEMPLATES,
  type BoardRecord,
  type SketchpadStore,
  type TemplateId,
} from "@/lib/types"

function formatTime(timestamp: number): string {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(timestamp)
}

function boardMeta(store: SketchpadStore) {
  return store.boards.map((board) => ({
    id: board.id,
    name: board.name,
    updatedAt: board.updatedAt,
  }))
}

export function Studio() {
  const storeRef = useRef<SketchpadStore | null>(null)
  const [ready, setReady] = useState(false)
  const [boards, setBoards] = useState<
    { id: string; name: string; updatedAt: number }[]
  >([])
  const [activeBoardId, setActiveBoardId] = useState("")
  const [activeBoard, setActiveBoard] = useState<BoardRecord | null>(null)
  const [status, setStatus] = useState("Ready")
  const [renameOpen, setRenameOpen] = useState(false)
  const [renameValue, setRenameValue] = useState("")
  const [deleteOpen, setDeleteOpen] = useState(false)
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null)
  const saveTimer = useRef<number | null>(null)
  const fitTimer = useRef<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const initialData = useMemo(
    () => ({
      elements: activeBoard?.elements ?? [],
      appState: {
        ...activeBoard?.appState,
        name: activeBoard?.name,
      },
      files: activeBoard?.files ?? {},
      scrollToContent: true,
    }),
    // Remounts are keyed by board id; snapshot the scene only when switching boards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeBoard, activeBoardId, ready],
  )

  useEffect(() => {
    let cancelled = false
    void loadHandDrawnFonts()
      .catch(() => undefined)
      .then(() => {
        if (cancelled) return
        const store = loadStore()
        storeRef.current = store
        setBoards(boardMeta(store))
        setActiveBoardId(store.activeBoardId)
        setActiveBoard(
          store.boards.find((board) => board.id === store.activeBoardId) ??
            store.boards[0],
        )
        setReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const syncBoardList = useCallback(() => {
    if (!storeRef.current) return
    const store = storeRef.current
    setBoards(boardMeta(store))
    setActiveBoardId(store.activeBoardId)
    setActiveBoard(
      store.boards.find((board) => board.id === store.activeBoardId) ??
        store.boards[0],
    )
  }, [])

  const persistNow = useCallback(() => {
    if (storeRef.current) {
      saveStore(storeRef.current)
    }
  }, [])

  const schedulePersist = useCallback(() => {
    if (saveTimer.current) {
      window.clearTimeout(saveTimer.current)
    }
    saveTimer.current = window.setTimeout(() => {
      persistNow()
      if (storeRef.current) {
        setBoards(boardMeta(storeRef.current))
      }
      setStatus("Saved locally")
    }, 250)
  }, [persistNow])

  useEffect(() => {
    return () => {
      if (saveTimer.current) {
        window.clearTimeout(saveTimer.current)
      }
      if (fitTimer.current) {
        window.clearTimeout(fitTimer.current)
      }
      persistNow()
    }
  }, [persistNow])

  const replaceStore = (next: SketchpadStore) => {
    storeRef.current = next
    persistNow()
    syncBoardList()
  }

  const switchBoard = (boardId: string) => {
    if (!storeRef.current || boardId === storeRef.current.activeBoardId) return
    persistNow()
    storeRef.current = { ...storeRef.current, activeBoardId: boardId }
    persistNow()
    syncBoardList()
    setStatus("Switched board")
  }

  const addBoard = (board: BoardRecord) => {
    if (!storeRef.current) return
    persistNow()
    replaceStore({
      version: 1,
      activeBoardId: board.id,
      boards: [board, ...storeRef.current.boards],
    })
    setStatus(`Opened ${board.name}`)
  }

  const createFromTemplate = (templateId: TemplateId) => {
    addBoard(createBoardFromTemplate(templateId))
  }

  const renameActiveBoard = () => {
    const name = renameValue.trim()
    if (!name || !storeRef.current) return
    replaceStore({
      ...storeRef.current,
      boards: storeRef.current.boards.map((board) =>
        board.id === activeBoardId
          ? { ...board, name, updatedAt: Date.now() }
          : board,
      ),
    })
    setRenameOpen(false)
    setStatus("Board renamed")
  }

  const duplicateActiveBoard = () => {
    if (!activeBoard) return
    addBoard(cloneBoard(activeBoard, `${activeBoard.name} copy`))
  }

  const deleteActiveBoard = () => {
    if (!storeRef.current) return
    if (storeRef.current.boards.length === 1) {
      const replacement = createBoardFromTemplate("blank")
      replaceStore({
        version: 1,
        activeBoardId: replacement.id,
        boards: [replacement],
      })
    } else {
      const remaining = storeRef.current.boards.filter(
        (board) => board.id !== activeBoardId,
      )
      replaceStore({
        ...storeRef.current,
        boards: remaining,
        activeBoardId: remaining[0].id,
      })
    }
    setDeleteOpen(false)
    setStatus("Board deleted")
  }

  const currentScene = () => {
    const api = apiRef.current
    if (!api) {
      throw new Error("Canvas is not ready")
    }
    return {
      elements: api.getSceneElements(),
      appState: api.getAppState(),
      files: api.getFiles(),
    }
  }

  const runExport = async (kind: "png" | "svg" | "json") => {
    try {
      if (!activeBoard) {
        throw new Error("Canvas is not ready")
      }
      const scene = currentScene()
      if (kind === "png") {
        await exportBoardPng(
          scene.elements,
          scene.appState,
          scene.files,
          activeBoard.name,
        )
      } else if (kind === "svg") {
        await exportBoardSvg(
          scene.elements,
          scene.appState,
          scene.files,
          activeBoard.name,
        )
      } else {
        exportBoardJson(
          scene.elements,
          scene.appState,
          scene.files,
          activeBoard.name,
        )
      }
      setStatus(`Exported ${kind.toUpperCase()}`)
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Export failed")
    }
  }

  const onImportFile = async (file: File | undefined) => {
    if (!file) return
    try {
      const imported = await importExcalidrawFile(file)
      const name = file.name.replace(/\.excalidraw$/i, "") || "Imported board"
      addBoard(
        createBoard(
          name,
          [...(imported.elements ?? [])],
          imported.appState ?? {},
          imported.files ?? {},
        ),
      )
      setStatus("Imported .excalidraw file")
    } catch {
      setStatus("Could not import that file")
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    }
  }

  const onSceneChange = (
    elements: readonly ExcalidrawElement[],
    appState: AppState,
    files: BinaryFiles,
  ) => {
    if (!storeRef.current) return
    storeRef.current = {
      ...storeRef.current,
      boards: storeRef.current.boards.map((board) =>
        board.id === storeRef.current?.activeBoardId
          ? {
              ...board,
              updatedAt: Date.now(),
              elements: [...elements],
              appState: persistableAppState(appState),
              files,
            }
          : board,
      ),
    }
    schedulePersist()
  }

  if (!ready || !activeBoard) {
    return (
      <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
        Loading sketchpad…
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-background text-foreground">
      <header className="flex h-12 shrink-0 items-center gap-3 border-b px-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-sm font-medium tracking-tight">Sketchpad</span>
          <Badge variant="outline">local-first</Badge>
        </div>
        <Separator orientation="vertical" className="h-6" />
        <button
          type="button"
          className="min-w-0 truncate text-left text-xs text-muted-foreground hover:text-foreground"
          data-testid="active-board-name"
          onClick={() => {
            setRenameValue(activeBoard.name)
            setRenameOpen(true)
          }}
        >
          {activeBoard.name}
        </button>
        <div className="ml-auto flex items-center gap-1.5">
          <span
            className="hidden text-[11px] text-muted-foreground sm:inline"
            data-testid="save-status"
          >
            {status}
          </span>
          <Button
            variant="outline"
            size="sm"
            data-testid="export-png"
            onClick={() => void runExport("png")}
          >
            <DownloadSimple data-icon="inline-start" />
            PNG
          </Button>
          <Button
            variant="outline"
            size="sm"
            data-testid="export-svg"
            onClick={() => void runExport("svg")}
          >
            SVG
          </Button>
          <Button
            variant="outline"
            size="sm"
            data-testid="export-json"
            onClick={() => void runExport("json")}
          >
            .excalidraw
          </Button>
          <Button
            variant="outline"
            size="sm"
            data-testid="import-json"
            onClick={() => fileInputRef.current?.click()}
          >
            <FileArrowUp data-icon="inline-start" />
            Import
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".excalidraw,application/json"
            className="hidden"
            data-testid="import-input"
            onChange={(event) => void onImportFile(event.target.files?.[0])}
          />
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="flex w-72 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground">
          <div className="flex items-center justify-between px-3 py-3">
            <div>
              <p className="text-xs font-medium">Boards</p>
              <p className="text-[11px] text-muted-foreground">
                Saved in this browser
              </p>
            </div>
            <Button
              size="sm"
              data-testid="new-board"
              onClick={() => addBoard(createBoard("Untitled board"))}
            >
              <Plus data-icon="inline-start" />
              New
            </Button>
          </div>
          <ScrollArea className="min-h-0 flex-1 px-2">
            <div className="flex flex-col gap-1 pb-3" data-testid="board-list">
              {boards.map((board) => {
                const active = board.id === activeBoardId
                return (
                  <div
                    key={board.id}
                    className={`flex items-start gap-1 border px-2 py-2 ${
                      active
                        ? "border-foreground bg-background"
                        : "border-transparent hover:bg-muted"
                    }`}
                  >
                    <button
                      type="button"
                      className="min-w-0 flex-1 text-left"
                      data-testid={`board-${board.id}`}
                      data-board-name={board.name}
                      onClick={() => switchBoard(board.id)}
                    >
                      <div className="truncate text-xs font-medium">
                        {board.name}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {formatTime(board.updatedAt)}
                      </div>
                    </button>
                    {active ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            data-testid="board-menu"
                            aria-label="Board actions"
                          >
                            <PencilSimple />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            data-testid="rename-board"
                            onClick={() => {
                              setRenameValue(activeBoard.name)
                              setRenameOpen(true)
                            }}
                          >
                            <PencilSimple />
                            Rename
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            data-testid="duplicate-board"
                            onClick={duplicateActiveBoard}
                          >
                            <Copy />
                            Duplicate
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            variant="destructive"
                            data-testid="delete-board"
                            onClick={() => setDeleteOpen(true)}
                          >
                            <Trash />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </ScrollArea>
          <Separator />
          <div className="px-3 py-3">
            <p className="mb-2 text-xs font-medium">Templates</p>
            <div className="flex flex-col gap-1.5">
              {TEMPLATES.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  data-testid={`template-${template.id}`}
                  className="border border-transparent px-2 py-2 text-left hover:border-border hover:bg-muted"
                  onClick={() => createFromTemplate(template.id)}
                >
                  <div className="text-xs font-medium">{template.name}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {template.description}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </aside>

        <main className="relative min-w-0 flex-1 bg-[#f8f9fa]">
          <div
            className="excalidraw-host absolute inset-0"
            data-testid="canvas-host"
          >
            <Excalidraw
              key={activeBoardId}
              name={activeBoard.name}
              autoFocus
              aiEnabled={false}
              initialData={initialData}
              excalidrawAPI={(api) => {
                apiRef.current = api
                if (fitTimer.current) {
                  window.clearTimeout(fitTimer.current)
                }
                fitTimer.current = window.setTimeout(() => {
                  api.scrollToContent(undefined, {
                    fitToViewport: true,
                    viewportZoomFactor: 0.82,
                    maxZoom: 1,
                    animate: false,
                  })
                }, 40)
              }}
              onChange={onSceneChange}
              UIOptions={{
                canvasActions: {
                  loadScene: false,
                  saveToActiveFile: false,
                  export: { saveFileToDisk: true },
                  saveAsImage: true,
                },
              }}
            >
              <MainMenu>
                <MainMenu.DefaultItems.SaveAsImage />
                <MainMenu.DefaultItems.Export />
                <MainMenu.DefaultItems.ClearCanvas />
                <MainMenu.Separator />
                <MainMenu.DefaultItems.ChangeCanvasBackground />
                <MainMenu.DefaultItems.Help />
              </MainMenu>
            </Excalidraw>
          </div>
        </main>
      </div>

      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename board</DialogTitle>
            <DialogDescription>
              The new name is stored with this board in localStorage.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={renameValue}
            data-testid="rename-input"
            onChange={(event) => setRenameValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") renameActiveBoard()
            }}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameOpen(false)}>
              Cancel
            </Button>
            <Button data-testid="rename-save" onClick={renameActiveBoard}>
              <FloppyDisk data-icon="inline-start" />
              Save name
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this board?</AlertDialogTitle>
            <AlertDialogDescription>
              {boards.length === 1
                ? "This is the last board. Deleting it opens a blank board."
                : "This removes the board from this browser."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              data-testid="confirm-delete"
              onClick={deleteActiveBoard}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
