"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  addEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import { toast } from "sonner"
import {
  RiAddLine,
  RiDeleteBinLine,
  RiDownload2Line,
  RiLinksLine,
  RiPlayLine,
  RiRefreshLine,
  RiSaveLine,
  RiSparklingLine,
  RiStopCircleLine,
} from "@remixicon/react"
import type { DesignSystem } from "@/lib/design/schema"
import type { FlowItem, ScreenItem } from "@/components/project/types"
import { PreviewFrame } from "@/components/preview/preview-frame"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

type ScreenNodeData = {
  screen: ScreenItem | undefined
  designSystem: DesignSystem
  fidelity: string
}

function ScreenFlowNode({ data, selected }: NodeProps) {
  const d = data as unknown as ScreenNodeData
  const screen = d.screen
  return (
    <div
      className={cn(
        "w-[260px] overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow",
        selected ? "border-primary shadow-[0_0_0_3px_rgba(43,75,255,0.18)]" : "border-border"
      )}
    >
      <Handle type="target" position={Position.Left} className="!h-2.5 !w-2.5 !border-primary !bg-background" />
      {screen?.html ? (
        <PreviewFrame
          designSystem={d.designSystem}
          html={screen.html}
          css={screen.css}
          fidelity={d.fidelity}
          thumbnail
        />
      ) : (
        <div className="flex aspect-[16/10] items-center justify-center bg-muted text-[11px] text-muted-foreground">
          {screen ? "Not generated yet" : "Unknown screen"}
        </div>
      )}
      <div className="border-t border-border px-3 py-2">
        <div className="truncate text-[13px] font-normal text-foreground">{screen?.name ?? "Missing screen"}</div>
        <div className="truncate font-mono text-[10px] text-muted-foreground">{screen?.slug ?? ""}</div>
      </div>
      <Handle type="source" position={Position.Right} className="!h-2.5 !w-2.5 !border-primary !bg-background" />
    </div>
  )
}

const NODE_TYPES = { screenNode: ScreenFlowNode }

type LocalFlow = FlowItem

function flowToRf(flow: LocalFlow | null, screensById: Map<string, ScreenItem>, designSystem: DesignSystem, fidelity: string) {
  if (!flow) return { nodes: [] as Node[], edges: [] as Edge[] }
  const nodes: Node[] = flow.nodes
    .filter((n) => screensById.has(n.screenId))
    .map((n) => ({
      id: n.screenId,
      type: "screenNode",
      position: { x: n.x, y: n.y },
      data: { screen: screensById.get(n.screenId), designSystem, fidelity },
    }))
  const edges: Edge[] = flow.edges.map((e) => ({
    id: e.id,
    source: e.fromScreenId,
    target: e.toScreenId,
    label: e.label || undefined,
    data: { hotspot: e.hotspot },
    markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
    style: { stroke: "#2B4BFF", strokeWidth: 1.5 },
    labelStyle: { fontSize: 11, fill: "var(--muted-foreground)" },
  }))
  return { nodes, edges }
}

export function FlowWorkspace({
  projectId,
  screens,
  flows: initialFlows,
  designSystem,
  fidelity,
}: {
  projectId: string
  screens: ScreenItem[]
  flows: FlowItem[]
  designSystem: DesignSystem
  fidelity: string
}) {
  const router = useRouter()
  const [flows, setFlows] = useState<LocalFlow[]>(initialFlows)
  const [selectedFlowId, setSelectedFlowId] = useState<string | null>(initialFlows[0]?.id ?? null)
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [workflow, setWorkflow] = useState("")
  const [planning, setPlanning] = useState(false)
  const [queue, setQueue] = useState<{ total: number; done: number; current: string | null; running: boolean } | null>(null)
  const [playing, setPlaying] = useState<{ flow: LocalFlow; screenId: string | null; history: string[] } | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const screensById = useMemo(() => new Map(screens.map((s) => [s.id, s])), [screens])
  const selectedFlow = flows.find((f) => f.id === selectedFlowId) ?? null

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync refreshed project flows into local state
    setFlows(initialFlows)
    setSelectedFlowId((prev) => (prev && initialFlows.some((f) => f.id === prev) ? prev : initialFlows[0]?.id ?? null))
  }, [initialFlows])

  useEffect(() => {
    const rf = flowToRf(selectedFlow, screensById, designSystem, fidelity)
    setNodes(rf.nodes)
    setEdges(rf.edges)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- new graph loaded from selected flow
    setDirty(false)
  }, [selectedFlow, screensById, designSystem, fidelity, setNodes, setEdges])

  async function persistGraph(flowId: string, nextNodes: Node[], nextEdges: Edge[], showToast = false) {
    const payload = {
      nodes: nextNodes
        .filter((n) => screensById.has(n.id))
        .map((n) => ({ screenId: n.id, x: Math.round(n.position.x), y: Math.round(n.position.y) })),
      edges: nextEdges
        .filter((e) => typeof e.source === "string" && typeof e.target === "string")
        .map((e) => ({
          fromScreenId: e.source,
          toScreenId: e.target,
          label: typeof e.label === "string" ? e.label : null,
          hotspot: ((e.data as { hotspot?: string | null } | undefined)?.hotspot ?? null) as string | null,
        })),
    }
    const res = await fetch(`/api/flows/${flowId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      throw new Error(data.error || "Could not save flow")
    }
    const data = await res.json()
    setFlows((prev) =>
      prev.map((f) =>
        f.id === flowId
          ? {
              ...f,
              name: data.flow.name,
              nodes: data.nodes.map((n: { id: string; screenId: string; x: number; y: number }) => ({
                id: n.id,
                screenId: n.screenId,
                x: n.x,
                y: n.y,
              })),
              edges: data.edges.map(
                (e: { id: string; fromScreenId: string; toScreenId: string; label: string | null; hotspot: string | null }) => ({
                  id: e.id,
                  fromScreenId: e.fromScreenId,
                  toScreenId: e.toScreenId,
                  label: e.label,
                  hotspot: e.hotspot,
                })
              ),
            }
          : f
      )
    )
    setDirty(false)
    if (showToast) toast.success("Flow saved")
  }

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!selectedFlowId) return
      setEdges((eds) => {
        const next = addEdge(
          {
            ...connection,
            markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
            style: { stroke: "#2B4BFF", strokeWidth: 1.5 },
            label: "Continue",
          },
          eds
        )
        setDirty(true)
        return next
      })
    },
    [setEdges, selectedFlowId]
  )

  async function saveGraph(showToast = true) {
    if (!selectedFlowId) return
    setBusy(true)
    try {
      await persistGraph(selectedFlowId, nodes, edges, showToast)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save flow.")
    } finally {
      setBusy(false)
    }
  }

  async function createFlow() {
    setBusy(true)
    try {
      const res = await fetch(`/api/projects/${projectId}/flows`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: `Flow ${flows.length + 1}` }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Could not create a flow.")
        return
      }
      const created: FlowItem = {
        id: data.flow.id,
        name: data.flow.name,
        createdAt: data.flow.createdAt,
        nodes: data.nodes.map((n: { id: string; screenId: string; x: number; y: number }) => ({
          id: n.id,
          screenId: n.screenId,
          x: n.x,
          y: n.y,
        })),
        edges: [],
      }
      setFlows((prev) => [...prev, created])
      setSelectedFlowId(created.id)
      toast.success("Flow created")
    } catch {
      toast.error("Network error.")
    } finally {
      setBusy(false)
    }
  }

  async function deleteFlow() {
    if (!selectedFlowId) return
    setBusy(true)
    try {
      const res = await fetch(`/api/flows/${selectedFlowId}`, { method: "DELETE" })
      if (!res.ok) throw new Error("failed")
      setFlows((prev) => prev.filter((f) => f.id !== selectedFlowId))
      setSelectedFlowId((prev) => {
        const remaining = flows.filter((f) => f.id !== prev)
        return remaining[0]?.id ?? null
      })
      toast.success("Flow deleted")
    } catch {
      toast.error("Could not delete the flow.")
    } finally {
      setBusy(false)
    }
  }

  async function scanLinks() {
    if (!selectedFlowId) return
    setScanning(true)
    try {
      const res = await fetch(`/api/flows/${selectedFlowId}/scan`, { method: "POST" })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Could not scan links.")
        return
      }
      setFlows((prev) =>
        prev.map((f) =>
          f.id === selectedFlowId
            ? {
                ...f,
                edges: data.edges.map(
                  (e: { id: string; fromScreenId: string; toScreenId: string; label: string | null; hotspot: string | null }) => ({
                    id: e.id,
                    fromScreenId: e.fromScreenId,
                    toScreenId: e.toScreenId,
                    label: e.label,
                    hotspot: e.hotspot,
                  })
                ),
              }
            : f
        )
      )
      toast.success(data.added > 0 ? `Added ${data.added} link edge${data.added === 1 ? "" : "s"}` : "No new links found")
    } catch {
      toast.error("Network error.")
    } finally {
      setScanning(false)
    }
  }

  async function consumeGeneration(screenId: string, prompt: string, signal: AbortSignal, mode: "workflow" | "system" | "screen" = "workflow") {
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId, screenId, prompt, mode }),
      signal,
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      throw new Error(data.error || "Generation failed")
    }
    if (!res.body) throw new Error("No stream")
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ""
    let errorMessage: string | null = null
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      let nl: number
      while ((nl = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, nl).trim()
        buffer = buffer.slice(nl + 1)
        if (!line) continue
        try {
          const event = JSON.parse(line)
          if (event.type === "error") errorMessage = event.message || "Generation failed"
        } catch {
          // ignore partial
        }
      }
    }
    if (errorMessage) throw new Error(errorMessage)
  }

  async function planAndGenerate() {
    const promptText = workflow.trim()
    if (promptText.length < 4) {
      toast.error("Describe the workflow, e.g. “signup, onboarding, dashboard”.")
      return
    }
    setPlanning(true)
    const controller = new AbortController()
    abortRef.current = controller
    try {
      const words = promptText.replace(/[^a-zA-Z0-9\s]/g, " ").trim().split(/\s+/).filter(Boolean).slice(0, 3)
      const name = `${words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ") || "Interactive"} workflow`.slice(0, 60)
      setQueue({ total: 1, done: 0, current: name, running: true })
      const createRes = await fetch(`/api/projects/${projectId}/screens`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, device: "desktop" }),
      })
      const createData = await createRes.json()
      if (!createRes.ok) throw new Error(createData.error || "Could not create the workflow artifact.")
      const screenId = createData.screen.id as string
      await consumeGeneration(screenId, promptText, controller.signal, "workflow")
      setWorkflow("")
      setQueue({ total: 1, done: 1, current: null, running: true })
      // Create/refresh a flow containing this artifact so it is playable on the canvas.
      const flowRes = await fetch(`/api/projects/${projectId}/flows`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: `${name}` }),
      })
      if (flowRes.ok) {
        const flowData = await flowRes.json()
        const created: FlowItem = {
          id: flowData.flow.id,
          name: flowData.flow.name,
          createdAt: flowData.flow.createdAt,
          nodes: (flowData.nodes as { id: string; screenId: string; x: number; y: number }[]).map((n) => ({
            id: n.id,
            screenId: n.screenId,
            x: n.x,
            y: n.y,
          })),
          edges: [],
        }
        setFlows((prev) => [...prev, created])
        setSelectedFlowId(created.id)
      }
      setQueue({ total: 1, done: 1, current: null, running: false })
      toast.success("Workflow artifact generated")
      router.refresh()
    } catch (err) {
      if (controller.signal.aborted) {
        setQueue((prev) => (prev ? { ...prev, running: false, current: null } : prev))
        toast.message("Generation stopped")
      } else {
        setQueue((prev) => (prev ? { ...prev, running: false, current: null } : prev))
        toast.error(err instanceof Error ? err.message : "Could not generate the workflow.")
      }
    } finally {
      setPlanning(false)
      abortRef.current = null
    }
  }

  function cancelQueue() {
    abortRef.current?.abort()
    setQueue((prev) => (prev ? { ...prev, running: false, current: null } : prev))
  }

  const startPlay = (flow: LocalFlow) => {
    const firstNode = flow.nodes[0]
    const startId = firstNode?.screenId ?? screens[0]?.id ?? null
    const startHistory = startId && screensById.get(startId) ? [screensById.get(startId)!.name] : []
    setPlaying({ flow, screenId: startId, history: startHistory })
  }

  const playScreen = playing?.screenId ? screensById.get(playing.screenId) ?? null : null

  function handlePlayNavigate(slug: string) {
    if (!playing) return
    const target = screens.find((s) => s.slug === slug)
    if (!target) {
      toast.error(`No screen has slug "${slug}" in this project.`)
      return
    }
    const inFlow = playing.flow.nodes.some((n) => n.screenId === target.id)
    if (!inFlow) {
      toast(`Jumped to ${target.name} (not in this flow)`)
    }
    setPlaying((prev) =>
      prev ? { ...prev, screenId: target.id, history: [...prev.history, target.name].slice(-6) } : prev
    )
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <RiSparklingLine className="h-4 w-4 text-primary" />
              <h2 className="font-display text-[26px] font-normal">Generate a workflow artifact</h2>
            </div>
            <p className="mt-1 max-w-2xl text-[13px] text-muted-foreground">
              Describe a journey in plain language. Frami builds ONE interactive HTML artifact with every view,
              button, modal and form wired up — press through the whole flow inside the file and download it for a
              real browser.
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <Textarea
            value={workflow}
            onChange={(e) => setWorkflow(e.target.value)}
            placeholder="e.g. A working booking workflow: landing, choose service, pick stylist, confirm — for a Nairobi salon"
            rows={2}
            className="flex-1"
            disabled={planning || Boolean(queue?.running)}
          />
          <Button
            className="btn-electric shrink-0"
            onClick={() => void planAndGenerate()}
            disabled={planning || Boolean(queue?.running)}
          >
            {planning ? "Designing artifact…" : "Generate workflow"}
          </Button>
        </div>
        {queue && (
          <div className="mt-4 rounded-lg border border-primary/25 bg-primary/[0.04] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
              <span>
                {queue.running
                  ? `Designing interactive artifact${queue.current ? `: ${queue.current}` : "…"}`
                  : queue.done === queue.total && queue.total > 0
                    ? "Interactive artifact ready"
                    : "Stopped"}
              </span>
              {queue.running && (
                <Button variant="ghost" size="sm" onClick={cancelQueue}>
                  <RiStopCircleLine className="h-4 w-4" />
                  Cancel
                </Button>
              )}
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${queue.total ? Math.round((queue.done / queue.total) * 100) : 0}%` }}
              />
            </div>
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-2">
        {flows.map((flow) => (
          <button
            key={flow.id}
            type="button"
            onClick={() => setSelectedFlowId(flow.id)}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-[13px] transition-colors",
              flow.id === selectedFlowId
                ? "border-primary bg-primary/[0.06] text-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            )}
          >
            {flow.name}
          </button>
        ))}
        <Button variant="outline" size="sm" onClick={() => void createFlow()} disabled={busy}>
          <RiAddLine className="h-3.5 w-3.5" />
          New flow
        </Button>
      </div>

      {!selectedFlow ? (
        <div className="rounded-xl border border-dashed border-border px-8 py-16 text-center">
          <h3 className="font-display text-[26px] font-light">No flow yet</h3>
          <p className="mx-auto mt-2 max-w-md text-[13px] text-muted-foreground">
            Create a flow to arrange your screens into a clickable journey, or use the planner above.
          </p>
          <Button className="btn-electric mt-5" onClick={() => void createFlow()} disabled={busy}>
            <RiAddLine className="h-4 w-4" />
            Create flow
          </Button>
        </div>
      ) : (
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => void saveGraph()} disabled={busy}>
                <RiSaveLine className="h-3.5 w-3.5" />
                {busy ? "Saving…" : dirty ? "Save changes" : "Save"}
              </Button>
              <Button variant="outline" size="sm" onClick={() => void scanLinks()} disabled={scanning}>
                <RiLinksLine className="h-3.5 w-3.5" />
                {scanning ? "Scanning…" : "Scan links"}
              </Button>
              <Button variant="outline" size="sm" onClick={() => startPlay(selectedFlow)} disabled={!screens.length}>
                <RiPlayLine className="h-3.5 w-3.5" />
                Play flow
              </Button>
              <Button variant="outline" size="sm" asChild>
                <a href={`/api/flows/${selectedFlow.id}/download`} download>
                  <RiDownload2Line className="h-3.5 w-3.5" />
                  HTML files
                </a>
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => router.refresh()}>
                <RiRefreshLine className="h-3.5 w-3.5" />
                Sync screens
              </Button>
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive" onClick={() => void deleteFlow()} disabled={busy}>
                <RiDeleteBinLine className="h-3.5 w-3.5" />
                Delete flow
              </Button>
            </div>
          </div>
          <div className="h-[560px] w-full">
            {selectedFlow.nodes.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                <p className="text-[13px] text-muted-foreground">
                  This flow has no HTML files. Generate files in the HTML files tab, then create a new flow.
                </p>
              </div>
            ) : (
              <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={NODE_TYPES}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                onNodesDelete={() => setDirty(true)}
                onEdgesDelete={() => setDirty(true)}
                onNodeDragStart={() => setDirty(true)}
                onNodeDragStop={() => {
                  if (selectedFlowId) {
                    void persistGraph(selectedFlowId, nodes, edges).catch(() =>
                      toast.error("Could not save flow positions.")
                    )
                  }
                }}
                fitView
              >
                <Background gap={28} size={1} color="var(--border)" />
                <Controls showInteractive={false} />
                <MiniMap pannable zoomable nodeColor="var(--primary)" maskColor="rgba(0,0,0,0.06)" />
              </ReactFlow>
            )}
          </div>
          <p className="border-t border-border px-4 py-2.5 text-[11px] text-muted-foreground">
            Drag from a node&apos;s right handle to another node to add an edge. Use{" "}
            <LinkBadge /> in generated HTML to create links automatically, then press Scan links.
          </p>
        </section>
      )}

      {playing && (
        <div className="fixed inset-0 z-50 flex flex-col bg-charcoal-950">
          <div className="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-charcoal-700 px-3 py-2 sm:px-4">
            <div className="flex min-w-0 items-center gap-3">
              <Button variant="ghost" size="sm" className="text-sand-100 hover:bg-charcoal-800 hover:text-sand-100" onClick={() => setPlaying(null)}>
                Close
              </Button>
              <div className="flex min-w-0 items-center gap-1.5 text-[12px] text-sand-400">
                {playing.history.map((name, i) => (
                  <span key={`${name}-${i}`} className="flex items-center gap-1.5">
                    {i > 0 && <span>/</span>}
                    <span className={i === playing.history.length - 1 ? "text-sand-100" : ""}>{name}</span>
                  </span>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden text-[11px] text-sand-400 sm:inline">{playing.flow.name}</span>
              <Button
                variant="outline"
                size="sm"
                className="border-charcoal-700 bg-charcoal-900 text-sand-100 hover:bg-charcoal-800 hover:text-sand-100"
                onClick={() => startPlay(playing.flow)}
              >
                <RiRefreshLine className="h-3.5 w-3.5" />
                Restart
              </Button>
            </div>
          </div>
          <div className="min-h-0 flex-1 bg-sand-50 p-4">
            {playScreen ? (
              <div className="mx-auto h-full max-w-[1440px] overflow-hidden rounded-xl border border-border bg-white">
                <PreviewFrame
                  designSystem={designSystem}
                  html={playScreen.html}
                  css={playScreen.css}
                  fidelity={fidelity}
                  deviceWidth={playScreen.device === "mobile" ? 390 : playScreen.device === "tablet" ? 820 : 1440}
                  zoom="fit"
                  onNavigate={handlePlayNavigate}
                />
              </div>
            ) : (
              <div className="flex h-full items-center justify-center text-[14px] text-charcoal-900">
                No screen to play.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function LinkBadge() {
  return <code className="rounded border border-border bg-muted px-1 py-0.5 font-mono text-[10px]">data-link=&quot;slug&quot;</code>
}
