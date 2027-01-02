import { Handle, Position, type NodeProps } from "@xyflow/react"
import {
  Bell,
  GitBranch,
  Play,
  Zap,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { KIND_LABELS, STATUS_LABELS, type WorkflowNode } from "@/types"
import { cn } from "@/lib/utils"

const KIND_ICON = {
  trigger: Zap,
  action: Play,
  decision: GitBranch,
  notification: Bell,
} as const

const KIND_TONE = {
  trigger: "border-amber-300 bg-amber-50",
  action: "border-sky-300 bg-sky-50",
  decision: "border-violet-300 bg-violet-50",
  notification: "border-emerald-300 bg-emerald-50",
} as const

export function WorkflowNodeCard({
  data,
  selected,
}: NodeProps<WorkflowNode>) {
  const Icon = KIND_ICON[data.kind]
  const isDecision = data.kind === "decision"

  return (
    <div
      data-testid={`node-${data.title}`}
      className={cn(
        "min-w-[196px] rounded-xl border bg-white px-3 py-2.5 shadow-sm",
        KIND_TONE[data.kind],
        selected && "ring-2 ring-neutral-900/80",
        data.status === "running" && "ring-2 ring-sky-500 shadow-md",
        data.status === "done" && "opacity-95",
      )}
    >
      {data.kind !== "trigger" && (
        <Handle
          type="target"
          position={Position.Left}
          className="!h-3.5 !w-3.5 !border-2 !border-white !bg-neutral-700"
        />
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-neutral-500">
          <Icon className="size-3.5" />
          {KIND_LABELS[data.kind]}
        </div>
        <Badge
          variant={data.status === "running" ? "default" : "outline"}
          className="h-5 px-1.5 text-[10px]"
        >
          {STATUS_LABELS[data.status]}
        </Badge>
      </div>

      <div className="mt-1 text-sm font-semibold text-neutral-900">
        {data.title}
      </div>
      <div className="mt-1 text-[11px] text-neutral-500">
        {data.assignee} · SLA {data.sla}
      </div>

      {isDecision ? (
        <>
          <Handle
            id="pass"
            type="source"
            position={Position.Right}
            className="!h-3.5 !w-3.5 !border-2 !border-white !bg-emerald-600"
          />
          <Handle
            id="fail"
            type="source"
            position={Position.Bottom}
            className="!h-3.5 !w-3.5 !border-2 !border-white !bg-rose-500"
          />
        </>
      ) : (
        <Handle
          type="source"
          position={Position.Right}
          className="!h-3.5 !w-3.5 !border-2 !border-white !bg-neutral-700"
        />
      )}
    </div>
  )
}
