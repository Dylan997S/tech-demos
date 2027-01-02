import { Bell, GitBranch, Play, Zap } from "lucide-react"
import { KIND_LABELS, NODE_KINDS, type NodeKind } from "@/types"

const ICONS = {
  trigger: Zap,
  action: Play,
  decision: GitBranch,
  notification: Bell,
} as const

type PaletteProps = {
  onAdd: (kind: NodeKind) => void
}

export function Palette({ onAdd }: PaletteProps) {
  return (
    <aside className="flex w-56 shrink-0 flex-col border-r bg-white">
      <div className="border-b px-3 py-3">
        <h2 className="text-sm font-semibold">Palette</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Drag onto the canvas or click to add.
        </p>
      </div>
      <div className="flex flex-col gap-2 p-3">
        {NODE_KINDS.map((kind) => {
          const Icon = ICONS[kind]
          return (
            <button
              key={kind}
              type="button"
              draggable
              data-testid={`palette-${kind}`}
              onDragStart={(event) => {
                event.dataTransfer.setData("application/workflow-kind", kind)
                event.dataTransfer.effectAllowed = "move"
              }}
              onClick={() => onAdd(kind)}
              className="flex items-center gap-2 rounded-lg border bg-neutral-50 px-2.5 py-2 text-left text-sm hover:bg-neutral-100"
            >
              <Icon className="size-4 text-neutral-600" />
              <span className="font-medium">{KIND_LABELS[kind]}</span>
            </button>
          )
        })}
      </div>
    </aside>
  )
}
