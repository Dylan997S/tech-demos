import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type NodeTypes,
  type EdgeTypes,
  MarkerType,
} from "@xyflow/react"
import {
  Download,
  FolderOpen,
  Maximize2,
  Play,
  RotateCcw,
  Square,
} from "lucide-react"
import { Inspector } from "@/components/Inspector"
import { LabeledEdge } from "@/components/LabeledEdge"
import { Palette } from "@/components/Palette"
import { WorkflowNodeCard } from "@/components/WorkflowNode"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { TooltipProvider } from "@/components/ui/tooltip"
import { PRESETS, loadPreset } from "@/presets"
import { buildSimulationPlan } from "@/simulate"
import {
  downloadDocument,
  loadSavedDocument,
  parseDocument,
  saveDocument,
} from "@/storage"
import type {
  NodeKind,
  PresetId,
  WorkflowDocument,
  WorkflowEdge,
  WorkflowNode,
  WorkflowNodeData,
} from "@/types"
import { KIND_LABELS } from "@/types"

const nodeTypes: NodeTypes = { workflow: WorkflowNodeCard }
const edgeTypes: EdgeTypes = { labeled: LabeledEdge }

const DEFAULT_DATA: Record<NodeKind, Omit<WorkflowNodeData, "status">> = {
  trigger: {
    title: "New trigger",
    kind: "trigger",
    assignee: "Owner",
    sla: "15 min",
    notes: "Starts the workflow.",
  },
  action: {
    title: "New action",
    kind: "action",
    assignee: "Owner",
    sla: "1 hour",
    notes: "Describe the work for this step.",
  },
  decision: {
    title: "New decision",
    kind: "decision",
    assignee: "Reviewer",
    sla: "4 hours",
    notes: "Branch on pass or fail.",
  },
  notification: {
    title: "New notification",
    kind: "notification",
    assignee: "Owner",
    sla: "15 min",
    notes: "Notify the sample team.",
  },
}

function wait(ms: number) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

function WorkflowBuilder() {
  const initial = useMemo(() => loadSavedDocument() ?? loadPreset("fulfillment"), [])
  const [documentName, setDocumentName] = useState(initial.name)
  const [presetId, setPresetId] = useState<PresetId | "custom">(initial.presetId)
  const [nodes, setNodes, onNodesChange] = useNodesState<WorkflowNode>(
    initial.nodes,
  )
  const [edges, setEdges, onEdgesChange] = useEdgesState<WorkflowEdge>(
    initial.edges,
  )
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null)
  const [simulating, setSimulating] = useState(false)
  const [saveState, setSaveState] = useState("Saved")
  const stopRef = useRef(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { fitView, screenToFlowPosition } = useReactFlow()

  const selectedNode = nodes.find((node) => node.id === selectedNodeId) ?? null
  const selectedEdge = edges.find((edge) => edge.id === selectedEdgeId) ?? null

  const currentDocument = useCallback((): WorkflowDocument => {
    return {
      version: 1,
      presetId,
      name: documentName,
      nodes,
      edges,
    }
  }, [documentName, edges, nodes, presetId])

  useEffect(() => {
    setSaveState("Saving…")
    const timer = window.setTimeout(() => {
      saveDocument(currentDocument())
      setSaveState("Saved")
    }, 350)
    return () => window.clearTimeout(timer)
  }, [currentDocument])

  const applyDocument = useCallback(
    (document: WorkflowDocument) => {
      stopRef.current = true
      setSimulating(false)
      setDocumentName(document.name)
      setPresetId(document.presetId)
      setNodes(document.nodes)
      setEdges(document.edges)
      setSelectedNodeId(null)
      setSelectedEdgeId(null)
      window.setTimeout(() => {
        void fitView({ padding: 0.18, duration: 250 })
      }, 40)
    },
    [fitView, setEdges, setNodes],
  )

  const addNode = useCallback(
    (kind: NodeKind, position?: { x: number; y: number }) => {
      const id = `${kind}-${crypto.randomUUID().slice(0, 8)}`
      const offset = nodes.length * 24
      const next: WorkflowNode = {
        id,
        type: "workflow",
        position: position ?? { x: 420 + offset, y: 360 + offset },
        data: { ...DEFAULT_DATA[kind], status: "idle" },
      }
      setNodes((current) => [...current, next])
      setSelectedNodeId(id)
      setSelectedEdgeId(null)
      setPresetId("custom")
    },
    [nodes.length, setNodes],
  )

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((current) =>
        addEdge(
          {
            ...connection,
            id: `e-${connection.source}-${connection.target}-${Date.now()}`,
            type: "labeled",
            label: "then",
            data: { label: "then" },
            markerEnd: { type: MarkerType.ArrowClosed },
          },
          current,
        ),
      )
      setPresetId("custom")
    },
    [setEdges],
  )

  const updateNode = useCallback(
    (id: string, patch: Partial<WorkflowNodeData>) => {
      setNodes((current) =>
        current.map((node) =>
          node.id === id ? { ...node, data: { ...node.data, ...patch } } : node,
        ),
      )
      setPresetId("custom")
    },
    [setNodes],
  )

  const updateEdgeLabel = useCallback(
    (id: string, label: string) => {
      setEdges((current) =>
        current.map((edge) =>
          edge.id === id
            ? { ...edge, label, data: { ...edge.data, label } }
            : edge,
        ),
      )
      setPresetId("custom")
    },
    [setEdges],
  )

  const deleteNode = useCallback(
    (id: string) => {
      setNodes((current) => current.filter((node) => node.id !== id))
      setEdges((current) =>
        current.filter((edge) => edge.source !== id && edge.target !== id),
      )
      setSelectedNodeId(null)
    },
    [setEdges, setNodes],
  )

  const deleteEdge = useCallback(
    (id: string) => {
      setEdges((current) => current.filter((edge) => edge.id !== id))
      setSelectedEdgeId(null)
    },
    [setEdges],
  )

  const resetStatuses = useCallback(() => {
    setNodes((current) =>
      current.map((node) => ({
        ...node,
        data: { ...node.data, status: "idle" },
      })),
    )
    setEdges((current) =>
      current.map((edge) => ({
        ...edge,
        animated: false,
        style: undefined,
      })),
    )
  }, [setEdges, setNodes])

  const runSimulation = useCallback(async () => {
    if (simulating) {
      stopRef.current = true
      setSimulating(false)
      resetStatuses()
      return
    }

    stopRef.current = false
    setSimulating(true)
    resetStatuses()
    await wait(80)

    const plan = buildSimulationPlan(nodes, edges)
    const visited = new Set<string>()

    for (const step of plan) {
      if (stopRef.current) break
      visited.add(step.nodeId)
      setNodes((current) =>
        current.map((node) =>
          node.id === step.nodeId
            ? { ...node, data: { ...node.data, status: "running" } }
            : node,
        ),
      )
      await wait(520)
      if (stopRef.current) break
      setNodes((current) =>
        current.map((node) =>
          node.id === step.nodeId
            ? { ...node, data: { ...node.data, status: "done" } }
            : node,
        ),
      )
      if (step.edgeIds.length > 0) {
        setEdges((current) =>
          current.map((edge) =>
            step.edgeIds.includes(edge.id)
              ? { ...edge, animated: true }
              : edge,
          ),
        )
        await wait(420)
        setEdges((current) =>
          current.map((edge) =>
            step.edgeIds.includes(edge.id)
              ? { ...edge, animated: false }
              : edge,
          ),
        )
      }
    }

    if (!stopRef.current) {
      setNodes((current) =>
        current.map((node) =>
          visited.has(node.id)
            ? node
            : { ...node, data: { ...node.data, status: "skipped" } },
        ),
      )
    }
    setSimulating(false)
  }, [edges, nodes, resetStatuses, setEdges, setNodes, simulating])

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault()
      const kind = event.dataTransfer.getData(
        "application/workflow-kind",
      ) as NodeKind
      if (!kind) return
      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      })
      addNode(kind, position)
    },
    [addNode, screenToFlowPosition],
  )

  const onImportFile = useCallback(
    async (file: File) => {
      const text = await file.text()
      const document = parseDocument(JSON.parse(text) as unknown)
      applyDocument(document)
    },
    [applyDocument],
  )

  return (
    <TooltipProvider>
      <div className="flex h-svh flex-col bg-neutral-100 text-foreground">
        <header className="flex items-center justify-between gap-3 border-b bg-white px-4 py-2.5">
          <div>
            <h1 className="whitespace-nowrap text-sm font-semibold tracking-tight">
              Order Workflow Builder
            </h1>
            <p className="whitespace-nowrap text-xs text-muted-foreground">
              {documentName} · sample data only · {saveState}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" data-testid="preset-switcher">
                  Presets
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {(Object.keys(PRESETS) as PresetId[]).map((id) => (
                  <DropdownMenuItem
                    key={id}
                    data-testid={`preset-${id}`}
                    onClick={() => applyDocument(loadPreset(id))}
                  >
                    {PRESETS[id].name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              variant="outline"
              data-testid="fit-view"
              onClick={() => void fitView({ padding: 0.18, duration: 250 })}
            >
              <Maximize2 />
              Fit view
            </Button>

            <Button
              data-testid="simulate-run"
              onClick={() => void runSimulation()}
            >
              {simulating ? <Square /> : <Play />}
              {simulating ? "Stop" : "Simulate Run"}
            </Button>

            <Button
              variant="outline"
              data-testid="reset-status"
              onClick={resetStatuses}
            >
              <RotateCcw />
              Reset
            </Button>

            <Button
              variant="outline"
              data-testid="export-json"
              onClick={() => downloadDocument(currentDocument())}
            >
              <Download />
              Export JSON
            </Button>

            <Button
              variant="outline"
              data-testid="import-json"
              onClick={() => fileInputRef.current?.click()}
            >
              <FolderOpen />
              Import
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              data-testid="import-file"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void onImportFile(file)
                event.target.value = ""
              }}
            />
          </div>
        </header>

        <div className="flex min-h-0 flex-1">
          <Palette onAdd={addNode} />

          <div className="relative min-w-0 flex-1">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={(_, node) => {
                setSelectedNodeId(node.id)
                setSelectedEdgeId(null)
              }}
              onEdgeClick={(_, edge) => {
                setSelectedEdgeId(edge.id)
                setSelectedNodeId(null)
              }}
              onPaneClick={() => {
                setSelectedNodeId(null)
                setSelectedEdgeId(null)
              }}
              onDrop={onDrop}
              onDragOver={(event) => {
                event.preventDefault()
                event.dataTransfer.dropEffect = "move"
              }}
              fitView
              fitViewOptions={{ padding: 0.18 }}
              connectionRadius={36}
              deleteKeyCode={["Backspace", "Delete"]}
              proOptions={{ hideAttribution: true }}
              defaultEdgeOptions={{
                type: "labeled",
                markerEnd: { type: MarkerType.ArrowClosed },
              }}
            >
              <Background gap={18} size={1} />
              <Controls showInteractive={false} />
              <MiniMap pannable zoomable />
            </ReactFlow>
            <div className="pointer-events-none absolute bottom-3 left-3 rounded-md border bg-white/90 px-2 py-1 text-[11px] text-muted-foreground">
              Drag handles to connect · {KIND_LABELS.decision} nodes expose pass
              and fail ports
            </div>
          </div>

          <Inspector
            node={selectedNode}
            edge={selectedEdge}
            nodes={nodes}
            onNodeChange={updateNode}
            onEdgeLabelChange={updateEdgeLabel}
            onDeleteNode={deleteNode}
            onDeleteEdge={deleteEdge}
          />
        </div>
      </div>
    </TooltipProvider>
  )
}

export default function App() {
  return (
    <ReactFlowProvider>
      <WorkflowBuilder />
    </ReactFlowProvider>
  )
}
