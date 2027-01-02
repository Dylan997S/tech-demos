import type {
  NodeKind,
  PresetId,
  WorkflowDocument,
  WorkflowEdge,
  WorkflowNode,
} from "@/types"

function node(
  id: string,
  x: number,
  y: number,
  kind: NodeKind,
  title: string,
  assignee: string,
  sla: string,
  notes: string,
): WorkflowNode {
  return {
    id,
    type: "workflow",
    position: { x, y },
    data: {
      title,
      kind,
      assignee,
      sla,
      notes,
      status: "idle",
    },
  }
}

function edge(
  id: string,
  source: string,
  target: string,
  label: string,
  sourceHandle?: string,
): WorkflowEdge {
  return {
    id,
    source,
    target,
    sourceHandle,
    type: "labeled",
    label,
    data: { label },
    markerEnd: { type: "arrowclosed" },
  }
}

export const PRESETS: Record<
  PresetId,
  { id: PresetId; name: string; description: string; document: WorkflowDocument }
> = {
  fulfillment: {
    id: "fulfillment",
    name: "E-commerce fulfillment",
    description:
      "Inquiry through quote, payment, photo QC, packing, and follow-up.",
    document: {
      version: 1,
      presetId: "fulfillment",
      name: "E-commerce fulfillment",
      nodes: [
        node(
          "inquiry",
          0,
          120,
          "trigger",
          "Inquiry",
          "Sales desk",
          "15 min",
          "Capture the sample request and SKU interest. No real customer data.",
        ),
        node(
          "quote",
          280,
          120,
          "action",
          "Quote",
          "Estimator",
          "2 hours",
          "Price the sample kit and share a mock quote.",
        ),
        node(
          "payment",
          560,
          120,
          "action",
          "Payment",
          "Finance",
          "1 day",
          "Record a sandbox payment confirmation.",
        ),
        node(
          "qc",
          840,
          120,
          "decision",
          "Quality Photo Check",
          "QC lead",
          "4 hours",
          "Review packing photos. Pass continues; retake loops back.",
        ),
        node(
          "pack",
          1140,
          40,
          "action",
          "Packing & Shipping",
          "Warehouse",
          "1 day",
          "Pack the sample order and mark it shipped.",
        ),
        node(
          "followup",
          1440,
          40,
          "notification",
          "Follow-up",
          "Support",
          "2 days",
          "Send a sample delivery check-in.",
        ),
        node(
          "retake",
          1140,
          260,
          "notification",
          "Request new photos",
          "QC lead",
          "4 hours",
          "Ask the warehouse for a clearer photo set.",
        ),
      ],
      edges: [
        edge("e-inquiry-quote", "inquiry", "quote", "then"),
        edge("e-quote-payment", "quote", "payment", "then"),
        edge("e-payment-qc", "payment", "qc", "then"),
        edge("e-qc-pack", "qc", "pack", "Pass", "pass"),
        edge("e-qc-retake", "qc", "retake", "Retake", "fail"),
        edge("e-pack-followup", "pack", "followup", "shipped"),
      ],
    },
  },
  content: {
    id: "content",
    name: "AI Content Pipeline",
    description:
      "Brief, draft, brand review, polish, publish, and stakeholder notice.",
    document: {
      version: 1,
      presetId: "content",
      name: "AI Content Pipeline",
      nodes: [
        node(
          "brief",
          0,
          120,
          "trigger",
          "Brief received",
          "Editor",
          "30 min",
          "A sample campaign brief lands in the queue.",
        ),
        node(
          "draft",
          280,
          120,
          "action",
          "Draft generation",
          "Writer",
          "2 hours",
          "Produce a first draft from the sample brief.",
        ),
        node(
          "review",
          560,
          120,
          "decision",
          "Brand review",
          "Brand lead",
          "1 day",
          "Approve the draft or send it back for revision.",
        ),
        node(
          "polish",
          860,
          40,
          "action",
          "Human polish",
          "Editor",
          "4 hours",
          "Tighten voice and claims before publish.",
        ),
        node(
          "publish",
          1140,
          40,
          "action",
          "Publish",
          "Publisher",
          "1 hour",
          "Ship the sample article to the staging site.",
        ),
        node(
          "notify",
          1420,
          40,
          "notification",
          "Notify stakeholders",
          "Editor",
          "15 min",
          "Ping the sample stakeholder list.",
        ),
        node(
          "revise",
          860,
          260,
          "notification",
          "Request revision",
          "Brand lead",
          "4 hours",
          "Return notes so the draft can be regenerated.",
        ),
      ],
      edges: [
        edge("e-brief-draft", "brief", "draft", "then"),
        edge("e-draft-review", "draft", "review", "then"),
        edge("e-review-polish", "review", "polish", "Approved", "pass"),
        edge("e-review-revise", "review", "revise", "Revise", "fail"),
        edge("e-polish-publish", "polish", "publish", "ready"),
        edge("e-publish-notify", "publish", "notify", "live"),
      ],
    },
  },
}

export function cloneDocument(document: WorkflowDocument): WorkflowDocument {
  return structuredClone(document)
}

export function loadPreset(id: PresetId): WorkflowDocument {
  return cloneDocument(PRESETS[id].document)
}
