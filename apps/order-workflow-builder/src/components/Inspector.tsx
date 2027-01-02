import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  KIND_LABELS,
  NODE_KINDS,
  type NodeKind,
  type WorkflowEdge,
  type WorkflowNode,
  type WorkflowNodeData,
} from "@/types"

type InspectorProps = {
  node: WorkflowNode | null
  edge: WorkflowEdge | null
  nodes: WorkflowNode[]
  onNodeChange: (id: string, patch: Partial<WorkflowNodeData>) => void
  onEdgeLabelChange: (id: string, label: string) => void
  onDeleteNode: (id: string) => void
  onDeleteEdge: (id: string) => void
}

export function Inspector({
  node,
  edge,
  nodes,
  onNodeChange,
  onEdgeLabelChange,
  onDeleteNode,
  onDeleteEdge,
}: InspectorProps) {
  const titleFor = (id: string) =>
    nodes.find((item) => item.id === id)?.data.title ?? id
  return (
    <aside className="flex w-72 shrink-0 flex-col border-l bg-white">
      <div className="border-b px-4 py-3">
        <h2 className="text-sm font-semibold">Inspector</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Edit the selected node or edge.
        </p>
      </div>

      <div className="flex-1 space-y-4 overflow-auto p-4">
        {node ? (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="inspector-title">Title</Label>
              <Input
                id="inspector-title"
                data-testid="inspector-title"
                value={node.data.title}
                onChange={(event) =>
                  onNodeChange(node.id, { title: event.target.value })
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label>Node type</Label>
              <Select
                value={node.data.kind}
                onValueChange={(value) =>
                  onNodeChange(node.id, { kind: value as NodeKind })
                }
              >
                <SelectTrigger className="w-full" data-testid="inspector-kind">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {NODE_KINDS.map((kind) => (
                    <SelectItem key={kind} value={kind}>
                      {KIND_LABELS[kind]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inspector-assignee">Assignee</Label>
              <Input
                id="inspector-assignee"
                data-testid="inspector-assignee"
                value={node.data.assignee}
                onChange={(event) =>
                  onNodeChange(node.id, { assignee: event.target.value })
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inspector-sla">SLA</Label>
              <Input
                id="inspector-sla"
                data-testid="inspector-sla"
                value={node.data.sla}
                onChange={(event) =>
                  onNodeChange(node.id, { sla: event.target.value })
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inspector-notes">Notes</Label>
              <Textarea
                id="inspector-notes"
                data-testid="inspector-notes"
                value={node.data.notes}
                onChange={(event) =>
                  onNodeChange(node.id, { notes: event.target.value })
                }
              />
            </div>

            <Button
              variant="destructive"
              className="w-full"
              onClick={() => onDeleteNode(node.id)}
            >
              Delete node
            </Button>
          </>
        ) : edge ? (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="inspector-edge-label">Edge label</Label>
              <Input
                id="inspector-edge-label"
                data-testid="inspector-edge-label"
                value={edge.data?.label ?? String(edge.label ?? "")}
                onChange={(event) =>
                  onEdgeLabelChange(edge.id, event.target.value)
                }
              />
            </div>
            <p className="text-xs text-muted-foreground">
              {titleFor(edge.source)} → {titleFor(edge.target)}
            </p>
            <Button
              variant="destructive"
              className="w-full"
              data-testid="disconnect-edge"
              onClick={() => onDeleteEdge(edge.id)}
            >
              Disconnect edge
            </Button>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Select a node to edit its title, assignee, SLA, notes, and type.
            Select an edge to rename or disconnect it.
          </p>
        )}
      </div>
    </aside>
  )
}
