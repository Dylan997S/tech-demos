import type { Edge, Node } from "@xyflow/react"

export const NODE_KINDS = [
  "trigger",
  "action",
  "decision",
  "notification",
] as const

export type NodeKind = (typeof NODE_KINDS)[number]

export const NODE_STATUSES = [
  "idle",
  "running",
  "done",
  "skipped",
] as const

export type NodeStatus = (typeof NODE_STATUSES)[number]

export type WorkflowNodeData = {
  title: string
  kind: NodeKind
  assignee: string
  sla: string
  notes: string
  status: NodeStatus
}

export type WorkflowEdgeData = {
  label: string
}

export type WorkflowNode = Node<WorkflowNodeData, "workflow">
export type WorkflowEdge = Edge<WorkflowEdgeData>

export type PresetId = "fulfillment" | "content"

export type WorkflowDocument = {
  version: 1
  presetId: PresetId | "custom"
  name: string
  nodes: WorkflowNode[]
  edges: WorkflowEdge[]
}

export const KIND_LABELS: Record<NodeKind, string> = {
  trigger: "Trigger",
  action: "Action",
  decision: "Decision",
  notification: "Notification",
}

export const STATUS_LABELS: Record<NodeStatus, string> = {
  idle: "Idle",
  running: "Running",
  done: "Done",
  skipped: "Skipped",
}
