import type { WorkflowDocument, WorkflowEdge, WorkflowNode } from "@/types"
import { NODE_KINDS, NODE_STATUSES } from "@/types"

export const STORAGE_KEY = "order-workflow-builder:v1"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function isNode(value: unknown): value is WorkflowNode {
  if (!isRecord(value) || typeof value.id !== "string") return false
  if (!isRecord(value.position)) return false
  if (typeof value.position.x !== "number" || typeof value.position.y !== "number") {
    return false
  }
  if (!isRecord(value.data)) return false
  const data = value.data
  return (
    typeof data.title === "string" &&
    typeof data.kind === "string" &&
    NODE_KINDS.includes(data.kind as (typeof NODE_KINDS)[number]) &&
    typeof data.assignee === "string" &&
    typeof data.sla === "string" &&
    typeof data.notes === "string" &&
    typeof data.status === "string" &&
    NODE_STATUSES.includes(data.status as (typeof NODE_STATUSES)[number])
  )
}

function isEdge(value: unknown): value is WorkflowEdge {
  if (!isRecord(value) || typeof value.id !== "string") return false
  return typeof value.source === "string" && typeof value.target === "string"
}

export function parseDocument(raw: unknown): WorkflowDocument {
  if (!isRecord(raw)) {
    throw new Error("Workflow JSON must be an object.")
  }
  if (!Array.isArray(raw.nodes) || !raw.nodes.every(isNode)) {
    throw new Error("Workflow JSON is missing valid nodes.")
  }
  if (!Array.isArray(raw.edges) || !raw.edges.every(isEdge)) {
    throw new Error("Workflow JSON is missing valid edges.")
  }

  const presetId =
    raw.presetId === "fulfillment" ||
    raw.presetId === "content" ||
    raw.presetId === "custom"
      ? raw.presetId
      : "custom"

  return {
    version: 1,
    presetId,
    name: typeof raw.name === "string" ? raw.name : "Imported workflow",
    nodes: raw.nodes.map((node) => ({
      ...node,
      type: "workflow",
      data: { ...node.data, status: "idle" },
    })),
    edges: raw.edges.map((edge) => {
      const label =
        (typeof edge.label === "string" && edge.label) ||
        (isRecord(edge.data) && typeof edge.data.label === "string"
          ? edge.data.label
          : "then")
      return {
        ...edge,
        type: "labeled",
        label,
        data: { label },
        markerEnd: edge.markerEnd ?? { type: "arrowclosed" },
      }
    }),
  }
}

export function loadSavedDocument(): WorkflowDocument | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return parseDocument(JSON.parse(raw) as unknown)
  } catch {
    return null
  }
}

export function saveDocument(document: WorkflowDocument) {
  const payload: WorkflowDocument = {
    ...document,
    nodes: document.nodes.map((node) => ({
      ...node,
      data: { ...node.data, status: "idle" },
    })),
    edges: document.edges.map((edge) => ({
      ...edge,
      animated: false,
      style: undefined,
    })),
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
}

export function downloadDocument(document: WorkflowDocument) {
  const payload: WorkflowDocument = {
    ...document,
    nodes: document.nodes.map((node) => ({
      ...node,
      data: { ...node.data, status: "idle" },
    })),
    edges: document.edges.map((edge) => ({
      ...edge,
      animated: false,
    })),
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  })
  const url = URL.createObjectURL(blob)
  const anchor = window.document.createElement("a")
  anchor.href = url
  anchor.download = `${document.name.replace(/\s+/g, "-").toLowerCase()}.json`
  anchor.click()
  URL.revokeObjectURL(url)
}
