import type { WorkflowEdge, WorkflowNode } from "@/types"

export type SimulationStep = {
  nodeId: string
  edgeIds: string[]
}

const PASS_LABEL = /^(pass|approved|yes|ok|ready|then|shipped|live)$/i

export function buildSimulationPlan(
  nodes: WorkflowNode[],
  edges: WorkflowEdge[],
): SimulationStep[] {
  const outgoing = new Map<string, WorkflowEdge[]>()
  const incomingCount = new Map<string, number>()

  for (const node of nodes) {
    outgoing.set(node.id, [])
    incomingCount.set(node.id, 0)
  }
  for (const edge of edges) {
    outgoing.get(edge.source)?.push(edge)
    incomingCount.set(edge.target, (incomingCount.get(edge.target) ?? 0) + 1)
  }

  const starts = nodes.filter(
    (node) =>
      node.data.kind === "trigger" || (incomingCount.get(node.id) ?? 0) === 0,
  )
  const queue = starts.map((node) => node.id)
  const visited = new Set<string>()
  const steps: SimulationStep[] = []

  while (queue.length > 0 && steps.length < 40) {
    const nodeId = queue.shift()
    if (!nodeId || visited.has(nodeId)) continue
    visited.add(nodeId)

    const node = nodes.find((item) => item.id === nodeId)
    const nextEdges = chooseEdges(node, outgoing.get(nodeId) ?? [])
    steps.push({ nodeId, edgeIds: nextEdges.map((edge) => edge.id) })

    for (const edge of nextEdges) {
      if (!visited.has(edge.target)) queue.push(edge.target)
    }
  }

  return steps
}

function chooseEdges(
  node: WorkflowNode | undefined,
  edges: WorkflowEdge[],
): WorkflowEdge[] {
  if (edges.length === 0) return []
  if (node?.data.kind !== "decision" || edges.length === 1) return edges

  const preferred = edges.find((edge) => {
    const label = edge.data?.label ?? String(edge.label ?? "")
    return edge.sourceHandle === "pass" || PASS_LABEL.test(label)
  })
  return preferred ? [preferred] : [edges[0]]
}
