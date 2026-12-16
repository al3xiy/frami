"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  RiAddLine,
  RiArrowDownLine,
  RiArrowLeftLine,
  RiArrowUpLine,
  RiCheckLine,
  RiDeleteBinLine,
  RiDownload2Line,
  RiExternalLinkLine,
  RiFileCopyLine,
  RiHistoryLine,
  RiMoonLine,
  RiRefreshLine,
  RiSettings3Line,
  RiSparklingLine,
  RiSunLine,
} from "@remixicon/react"
import type { DesignSystem } from "@/lib/design/schema"
import type { CommentItem, ScreenItem } from "@/components/project/types"
import { PreviewFrame } from "@/components/preview/preview-frame"
import { preparePartialForPreview } from "@/lib/html/client-sanitize"
import { scanSections, sectionLabel } from "@/lib/html/sections"
import { QUICK_ACTIONS } from "@/lib/ai/roles"
import { MAX_PROMPT_LENGTH } from "@/config/app"
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { useIsMobile } from "@/hooks/use-mobile"

export type EditorVersion = {
  id: string
  screenId: string
  html: string
  css: string
  prompt: string | null
  kind: string
  model: string | null
  createdAt: string
}

type EditorProject = {
  id: string
  name: string
  description: string | null
  designSystem: DesignSystem
  fidelity: string
}

type EditorScreen = {
  id: string
  name: string
  slug: string
  device: string
  html: string
  css: string
}

const DEVICES = [
  { id: "desktop", label: "Desktop", width: 1440 },
  { id: "tablet", label: "Tablet", width: 820 },
  { id: "mobile", label: "Mobile", width: 390 },
] as const

type ZoomValue = "fit" | 50 | 75 | 100

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
}

export function EditorWorkspace({
  project,
  screen,
  initialScreens,
  initialVersions,
  initialComments,
  hasGenerator,
}: {
  project: EditorProject
  screen: EditorScreen
  initialScreens: ScreenItem[]
  initialVersions: EditorVersion[]
  initialComments: CommentItem[]
  hasGenerator: boolean
}) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const screenId = screen.id

  const [screensList, setScreensList] = useState<ScreenItem[]>(initialScreens)
  const [screenName, setScreenName] = useState(screen.name)
  const [html, setHtml] = useState(screen.html)
  const [css, setCss] = useState(screen.css)
  const [device, setDevice] = useState(screen.device)
  const [fidelity, setFidelity] = useState(project.fidelity)
  const [previewTheme, setPreviewTheme] = useState<"light" | "dark">("light")
  const [zoom, setZoom] = useState<ZoomValue>("fit")
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null)
  const [scrollTarget, setScrollTarget] = useState<{ id: string; nonce: number } | null>(null)
  const [rightTab, setRightTab] = useState("prompt")

  const [promptInput, setPromptInput] = useState("")
  const [sectionPrompt, setSectionPrompt] = useState("")
  const [codeHtml, setCodeHtml] = useState(screen.html)
  const [codeCss, setCodeCss] = useState(screen.css)

  const [streaming, setStreaming] = useState<{ active: boolean; mode: "generate" | "edit" | "section" | null }>({
    active: false,
    mode: null,
  })
  const [streamPreview, setStreamPreview] = useState<{ html: string; css: string } | null>(null)
  const [streamingStatus, setStreamingStatus] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const [modelsReady, setModelsReady] = useState(hasGenerator)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameDraft, setRenameDraft] = useState("")
  const [hoverVersion, setHoverVersion] = useState<EditorVersion | null>(null)
  const [activeCommentId, setActiveCommentId] = useState<string | null>(null)
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState<string | null>(null)
  const [scrollNonce, setScrollNonce] = useState(0)
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    return () => abortRef.current?.abort()
  }, [])

  const { data: versions = initialVersions } = useQuery<EditorVersion[]>({
    queryKey: ["versions", screenId],
    queryFn: async () => {
      const res = await fetch(`/api/screens/${screenId}/versions`)
      if (!res.ok) throw new Error("Failed to load versions")
      const data = await res.json()
      return data.versions as EditorVersion[]
    },
    initialData: initialVersions,
    staleTime: 5_000,
  })

  const { data: comments = initialComments } = useQuery<CommentItem[]>({
    queryKey: ["comments", screenId],
    queryFn: async () => {
      const res = await fetch(`/api/screens/${screenId}/comments`)
      if (!res.ok) throw new Error("Failed to load comments")
      const data = await res.json()
      return data.comments as CommentItem[]
    },
    initialData: initialComments,
    staleTime: 5_000,
  })

  const sections = useMemo(
    () => scanSections(html).map((s) => ({ id: s.id, label: sectionLabel(s.html) })),
    [html]
  )

  const markSaved = useCallback(() => {
    setSavedAt(1)
    window.setTimeout(() => setSavedAt(null), 2600)
  }, [])

  const deviceWidth = DEVICES.find((d) => d.id === device)?.width ?? 1440
  const streamingShowsPreview = streaming.active && streaming.mode !== "section" && streamPreview
  const previewHtml = streamingShowsPreview ? streamPreview!.html : html
  const previewCss = streamingShowsPreview ? streamPreview!.css : css

  function selectSection(id: string) {
    setSelectedSectionId(id)
    setScrollNonce((n) => n + 1)
    setScrollTarget({ id, nonce: scrollNonce + 1 })
  }

  function changeRightTab(value: string) {
    if (value === "code") {
      setCodeHtml(html)
      setCodeCss(css)
    }
    setRightTab(value)
  }

  async function runStream(url: string, body: unknown, mode: "generate" | "edit" | "section"): Promise<boolean> {
    let success = false
    if (streaming.active) return false
    const controller = new AbortController()
    abortRef.current = controller
    setStreaming({ active: true, mode })
    setStreamingStatus(null)
    setStreamPreview(null)
    let accumulated = ""
    let lastPaint = 0
    let doneEvent: {
      type: "done"
      html: string
      css: string
      kind: string
      versionId?: string
      model?: string
    } | null = null
    let errorMessage: string | null = null

    const handleLine = (line: string) => {
      let event: Record<string, unknown>
      try {
        event = JSON.parse(line)
      } catch {
        return
      }
      if (event.type === "delta" && typeof event.text === "string") {
        accumulated += event.text
        if (mode !== "section") {
          const now = Date.now()
          if (now - lastPaint >= 120) {
            lastPaint = now
            setStreamPreview(preparePartialForPreview(accumulated))
          }
        }
      } else if (event.type === "done" && typeof event.html === "string") {
        doneEvent = event as unknown as typeof doneEvent
      } else if (event.type === "status" && typeof event.message === "string") {
        setStreamingStatus(event.message)
      } else if (event.type === "error") {
        errorMessage = typeof event.message === "string" ? event.message : "Generation failed"
      }
    }

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || `Request failed (${res.status})`)
      }
      if (!res.body) throw new Error("No stream received.")
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ""
      while (true) {
        const { done, value } = await reader.read()
        if (done) {
          buffer += decoder.decode()
          break
        }
        buffer += decoder.decode(value, { stream: true })
        let idx: number
        while ((idx = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, idx).trim()
          buffer = buffer.slice(idx + 1)
          if (line) handleLine(line)
        }
      }
      if (buffer.trim()) handleLine(buffer.trim())
      if (errorMessage) throw new Error(errorMessage)
      if (!doneEvent) throw new Error("The stream ended before a result arrived.")

      const finalEvent = doneEvent as { html: string; css: string; kind: string }
      setHtml(finalEvent.html)
      setCss(finalEvent.css)
      setCodeHtml(finalEvent.html)
      setCodeCss(finalEvent.css)
      setStreamPreview(null)
      setModelsReady(true)
      success = true
      markSaved()
      await queryClient.invalidateQueries({ queryKey: ["versions", screenId] })
      if (mode === "section") {
        toast.success("Section updated")
      } else if (mode === "generate") {
        toast.success("Screen generated")
      } else {
        toast.success("Screen updated")
      }
    } catch (err) {
      if (controller.signal.aborted) {
        toast.message("Generation cancelled")
      } else {
        toast.error(err instanceof Error ? err.message : "Generation failed")
      }
    } finally {
      setStreaming({ active: false, mode: null })
      setStreamingStatus(null)
      setStreamPreview(null)
      abortRef.current = null
    }
    return success
  }

  function cancelStream() {
    abortRef.current?.abort()
  }

  async function submitPrompt() {
    const prompt = promptInput.trim()
    if (prompt.length < 2) {
      toast.error("Describe what you want to generate or change.")
      return
    }
    if (streaming.active) return
    setPromptInput("")
    const ok =
      sections.length === 0
        ? await runStream("/api/generate", { projectId: project.id, screenId, prompt }, "generate")
        : await runStream("/api/edit", { projectId: project.id, screenId, mode: "edit", prompt }, "edit")
    if (!ok) setPromptInput(prompt)
  }

  async function runSection(instruction: string, quickAction?: string) {
    const targetSection = sections.find((s) => s.id === selectedSectionId)
    if (!targetSection) {
      toast.error("Select a section from the outline first.")
      return
    }
    if (!instruction.trim() && !quickAction) {
      toast.error("Describe how to change this section.")
      return
    }
    await runStream(
      "/api/edit",
      {
        projectId: project.id,
        screenId,
        mode: "section",
        sectionId: targetSection.id,
        prompt: instruction.trim() || undefined,
        quickAction,
      },
      "section"
    )
  }

  async function sectionAction(action: "delete" | "move", sectionId: string, direction?: -1 | 1) {
    if (streaming.active) return
    setBusy(`${action}:${sectionId}`)
    try {
      const res = await fetch(`/api/screens/${screenId}/sections`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, sectionId, direction }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Could not update sections.")
        return
      }
      setHtml(data.html)
      setCss(data.css)
      setCodeHtml(data.html)
      setCodeCss(data.css)
      if (action === "delete" && selectedSectionId === sectionId) setSelectedSectionId(null)
      markSaved()
      await queryClient.invalidateQueries({ queryKey: ["versions", screenId] })
      toast.success(action === "delete" ? "Section deleted" : "Section moved")
    } catch {
      toast.error("Network error.")
    } finally {
      setBusy(null)
    }
  }

  async function applyCode() {
    if (streaming.active) return
    setBusy("code")
    try {
      const res = await fetch(`/api/screens/${screenId}/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ html: codeHtml, css: codeCss }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Could not apply code.")
        return
      }
      setHtml(data.html)
      setCss(data.css)
      setCodeHtml(data.html)
      setCodeCss(data.css)
      markSaved()
      await queryClient.invalidateQueries({ queryKey: ["versions", screenId] })
      toast.success("Code applied and sanitised")
    } catch {
      toast.error("Network error.")
    } finally {
      setBusy(null)
    }
  }

  async function restoreVersion(versionId: string) {
    if (streaming.active) return
    setBusy(`restore:${versionId}`)
    try {
      const res = await fetch(`/api/versions/${versionId}/restore`, { method: "POST" })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Could not restore this version.")
        return
      }
      setHtml(data.html)
      setCss(data.css)
      setCodeHtml(data.html)
      setCodeCss(data.css)
      markSaved()
      await queryClient.invalidateQueries({ queryKey: ["versions", screenId] })
      toast.success("Version restored")
    } catch {
      toast.error("Network error.")
    } finally {
      setBusy(null)
    }
  }

  async function changeDevice(next: string) {
    const previous = device
    setDevice(next)
    setScreensList((prev) => prev.map((s) => (s.id === screenId ? { ...s, device: next } : s)))
    try {
      const res = await fetch(`/api/screens/${screenId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ device: next }),
      })
      if (!res.ok) throw new Error("failed")
    } catch {
      setDevice(previous)
      setScreensList((prev) => prev.map((s) => (s.id === screenId ? { ...s, device: previous } : s)))
      toast.error("Could not change device.")
    }
  }

  async function changeFidelity(next: "hifi" | "wireframe") {
    const previous = fidelity
    setFidelity(next)
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fidelity: next }),
      })
      if (!res.ok) throw new Error("failed")
      markSaved()
    } catch {
      setFidelity(previous)
      toast.error("Could not save fidelity.")
    }
  }

  function startRename(target: ScreenItem) {
    setRenamingId(target.id)
    setRenameDraft(target.name)
  }

  async function commitRename(targetId: string) {
    const next = renameDraft.trim()
    setRenamingId(null)
    if (!next) return
    const previous = screensList.find((s) => s.id === targetId)?.name ?? ""
    if (next === previous) return
    setScreensList((prev) => prev.map((s) => (s.id === targetId ? { ...s, name: next } : s)))
    if (targetId === screenId) setScreenName(next)
    try {
      const res = await fetch(`/api/screens/${targetId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: next }),
      })
      if (!res.ok) throw new Error("failed")
      router.refresh()
    } catch {
      setScreensList((prev) => prev.map((s) => (s.id === targetId ? { ...s, name: previous } : s)))
      if (targetId === screenId) setScreenName(previous)
      toast.error("Could not rename the screen.")
    }
  }

  async function reorderScreens(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= screensList.length) return
    const previous = screensList
    const next = [...screensList]
    ;[next[index], next[target]] = [next[target], next[index]]
    setScreensList(next)
    try {
      const res = await fetch(`/api/projects/${project.id}/screens`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: next.map((s) => s.id) }),
      })
      if (!res.ok) throw new Error("failed")
    } catch {
      setScreensList(previous)
      toast.error("Could not reorder screens.")
    }
  }

  async function duplicateScreen(targetId: string) {
    try {
      const res = await fetch(`/api/screens/${targetId}/duplicate`, { method: "POST" })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Could not duplicate the screen.")
        return
      }
      toast.success("Screen duplicated")
      router.push(`/app/p/${project.id}/s/${data.screen.id}`)
      router.refresh()
    } catch {
      toast.error("Network error.")
    }
  }

  async function addCommentAction(commentId: string, action: "resolve" | "reopen" | "reply") {
    if (action === "reply") {
      const body = (replyDrafts[commentId] ?? "").trim()
      if (!body) {
        toast.error("Write a reply first.")
        return
      }
      setBusy(`reply:${commentId}`)
      try {
        const res = await fetch(`/api/comments/${commentId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, body }),
        })
        const data = await res.json()
        if (!res.ok) {
          toast.error(data.error || "Could not post reply.")
          return
        }
        queryClient.setQueryData<CommentItem[]>(["comments", screenId], (prev = []) => [
          ...prev,
          { ...data.comment, createdAt: new Date(data.comment.createdAt).toISOString() },
        ])
        setReplyDrafts((prev) => ({ ...prev, [commentId]: "" }))
      } catch {
        toast.error("Network error.")
      } finally {
        setBusy(null)
      }
      return
    }
    setBusy(`${action}:${commentId}`)
    try {
      const res = await fetch(`/api/comments/${commentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Could not update comment.")
        return
      }
      queryClient.setQueryData<CommentItem[]>(["comments", screenId], (prev = []) =>
        prev.map((c) => (c.id === commentId ? { ...c, status: data.comment.status } : c))
      )
    } catch {
      toast.error("Network error.")
    } finally {
      setBusy(null)
    }
  }

  function handlePreviewNavigate(slug: string) {
    const target = screensList.find((s) => s.slug === slug)
    if (!target) {
      toast.error(`No screen with slug "${slug}" in this project.`)
      return
    }
    router.push(`/app/p/${project.id}/s/${target.id}`)
  }

  const rootComments = comments
    .filter((c) => !c.parentId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const unresolvedCount = rootComments.filter((c) => c.status === "open").length
  const pins = rootComments.filter((c) => c.x !== null && c.y !== null)
  const selectedSection = sections.find((s) => s.id === selectedSectionId) ?? null
  const chatVersions = [...versions].reverse().slice(-24)
  const chatEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (rightTab === "prompt") {
      chatEndRef.current?.scrollIntoView({ block: "nearest" })
    }
  }, [rightTab, versions.length, streaming.active])

  const isMobile = useIsMobile()

  const leftPanelContent = (
    <>
      <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
        <span className="label-caps">Screens</span>
        <Link
          href={`/app/p/${project.id}?new=screen`}
          className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
          title="New screen"
          aria-label="New screen"
        >
          <RiAddLine className="h-4 w-4" />
        </Link>
      </div>
      <div className="max-h-[200px] overflow-y-auto p-2 lg:max-h-[42%]">
        {screensList.map((s, index) => {
          const active = s.id === screenId
          return (
            <div
              key={s.id}
              className={cn(
                "group flex items-center gap-1 rounded-lg border px-2 py-1.5 transition-colors",
                active ? "border-primary/30 bg-primary/[0.06]" : "border-transparent hover:bg-accent/60"
              )}
            >
              <div className="min-w-0 flex-1">
                {renamingId === s.id ? (
                  <input
                    autoFocus
                    value={renameDraft}
                    onChange={(e) => setRenameDraft(e.target.value)}
                    onBlur={() => void commitRename(s.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        void commitRename(s.id)
                      } else if (e.key === "Escape") {
                        setRenamingId(null)
                      }
                    }}
                    className="w-full rounded border border-primary bg-background px-1.5 py-0.5 text-[12px] outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => router.push(`/app/p/${project.id}/s/${s.id}`)}
                    className="block w-full truncate text-left text-[12px] text-foreground"
                    title={s.name}
                  >
                    {s.name}
                  </button>
                )}
                <span className="block truncate font-mono text-[10px] text-muted-foreground">{s.slug}</span>
              </div>
              <div className="flex shrink-0 items-center opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                <IconButton label="Move up" disabled={index === 0} onClick={() => void reorderScreens(index, -1)}>
                  <RiArrowUpLine className="h-3 w-3" />
                </IconButton>
                <IconButton label="Move down" disabled={index === screensList.length - 1} onClick={() => void reorderScreens(index, 1)}>
                  <RiArrowDownLine className="h-3 w-3" />
                </IconButton>
                <IconButton label="Rename" onClick={() => startRename(s)}>
                  <RiSettings3Line className="h-3 w-3" />
                </IconButton>
                <IconButton label="Duplicate" onClick={() => void duplicateScreen(s.id)}>
                  <RiFileCopyLine className="h-3 w-3" />
                </IconButton>
              </div>
            </div>
          )
        })}
      </div>

      <div className="flex items-center justify-between border-t border-b border-border px-3 py-2.5">
        <span className="label-caps">Sections</span>
        <span className="text-[10px] text-muted-foreground">{sections.length}</span>
      </div>
      <div className="max-h-[280px] overflow-y-auto p-2 lg:max-h-none lg:flex-1">
        {sections.length === 0 ? (
          <p className="px-2 py-4 text-[12px] leading-relaxed text-muted-foreground">
            No sections yet. Describe this screen in the Prompt tab to generate it.
          </p>
        ) : (
          <div className="space-y-1">
            {sections.map((section, index) => {
              const active = section.id === selectedSectionId
              return (
                <div
                  key={section.id}
                  className={cn(
                    "group rounded-lg border px-2 py-1.5 transition-colors",
                    active ? "border-primary/40 bg-primary/[0.06]" : "border-transparent hover:bg-accent/60"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => selectSection(section.id)}
                    className="flex w-full items-start gap-2 text-left"
                  >
                    <span className="mt-0.5 font-mono text-[10px] text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-mono text-[11px] text-foreground">{section.id}</span>
                      {section.label && (
                        <span className="block truncate text-[11px] text-muted-foreground">{section.label}</span>
                      )}
                    </span>
                  </button>
                  <div
                    className={cn(
                      "mt-1 flex items-center justify-end gap-0.5",
                      active ? "opacity-100" : "opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100"
                    )}
                  >
                    <IconButton
                      label="Regenerate section"
                      disabled={streaming.active}
                      onClick={() => {
                        setSelectedSectionId(section.id)
                        setScrollNonce((n) => n + 1)
                        setScrollTarget({ id: section.id, nonce: scrollNonce + 1 })
                        setRightTab("section")
                        void runStream(
                          "/api/edit",
                          {
                            projectId: project.id,
                            screenId,
                            mode: "section",
                            sectionId: section.id,
                            prompt:
                              "Regenerate this section as a fresh variation with the same purpose and data-section id, keeping the same content intent.",
                          },
                          "section"
                        )
                      }}
                    >
                      <RiRefreshLine className={cn("h-3 w-3", streaming.active && streaming.mode === "section" && active && "animate-spin")} />
                    </IconButton>
                    <IconButton label="Move section up" disabled={index === 0 || streaming.active} onClick={() => void sectionAction("move", section.id, -1)}>
                      <RiArrowUpLine className="h-3 w-3" />
                    </IconButton>
                    <IconButton
                      label="Move section down"
                      disabled={index === sections.length - 1 || streaming.active}
                      onClick={() => void sectionAction("move", section.id, 1)}
                    >
                      <RiArrowDownLine className="h-3 w-3" />
                    </IconButton>
                    <IconButton
                      label="Delete section"
                      disabled={streaming.active || busy === `delete:${section.id}`}
                      onClick={() => {
                        if (sections.length <= 1) {
                          toast.error("A screen needs at least one section.")
                          return
                        }
                        void sectionAction("delete", section.id)
                      }}
                    >
                      <RiDeleteBinLine className="h-3 w-3" />
                    </IconButton>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </>
  )

  const centerPanelContent = (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3 py-2">
        <div className="flex items-center gap-1">
          {DEVICES.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => void changeDevice(d.id)}
              className={cn(
                "rounded-md px-2.5 py-1 text-[11px] transition-colors",
                device === d.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              {d.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1 rounded-md border border-border p-0.5 sm:flex">
            {(["fit", 50, 75, 100] as ZoomValue[]).map((z) => (
              <button
                key={String(z)}
                type="button"
                onClick={() => setZoom(z)}
                className={cn(
                  "rounded px-2 py-0.5 text-[10px] transition-colors",
                  zoom === z ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {z === "fit" ? "Fit" : `${z}%`}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-0.5 rounded-md border border-border p-0.5">
            <button
              type="button"
              onClick={() => setPreviewTheme("light")}
              className={cn(
                "rounded p-1 transition-colors",
                previewTheme === "light" ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
              title="Light preview"
              aria-label="Light preview"
            >
              <RiSunLine className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPreviewTheme("dark")}
              className={cn(
                "rounded p-1 transition-colors",
                previewTheme === "dark" ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
              title="Dark preview"
              aria-label="Dark preview"
            >
              <RiMoonLine className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-0.5 rounded-md border border-border p-0.5">
            <button
              type="button"
              onClick={() => void changeFidelity("wireframe")}
              className={cn(
                "rounded px-2 py-0.5 text-[10px] transition-colors",
                fidelity === "wireframe" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              Wireframe
            </button>
            <button
              type="button"
              onClick={() => void changeFidelity("hifi")}
              className={cn(
                "rounded px-2 py-0.5 text-[10px] transition-colors",
                fidelity === "hifi" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              Hi-fi
            </button>
          </div>
        </div>
      </div>

      {streaming.active && <div className="h-0.5 w-full animate-pulse bg-primary" aria-hidden="true" />}

      <div className="relative min-h-0 flex-1 overflow-hidden bg-[radial-gradient(circle_at_1px_1px,var(--border)_1px,transparent_0)] [background-size:22px_22px] p-3">
        {html.trim().length === 0 && !streaming.active ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
            <RiSparklingLine className="h-6 w-6 text-primary" />
            <h2 className="max-w-md font-display text-[30px] leading-tight font-light">
              Describe this screen in the Prompt tab.
            </h2>
            <p className="max-w-sm text-[13px] text-muted-foreground">
              Generated HTML streams straight into this canvas. Try: “A landing page hero for a Kenyan
              bookkeeping app with pricing and three feature cards.”
            </p>
            {!hasGenerator && (
              <Link href="/app/settings/models" className="text-[13px] text-primary underline underline-offset-4">
                Pick a generator model first
              </Link>
            )}
          </div>
        ) : (
          <div className="relative h-full w-full">
            <div className="h-full w-full overflow-hidden rounded-lg border border-border bg-white">
              <PreviewFrame
                designSystem={project.designSystem}
                html={previewHtml}
                css={previewCss}
                fidelity={fidelity}
                previewTheme={previewTheme}
                deviceWidth={deviceWidth}
                zoom={zoom}
                scrollTarget={scrollTarget}
                highlightSection={selectedSection?.id ?? null}
                onNavigate={handlePreviewNavigate}
                onSectionClick={(id) => setSelectedSectionId(id)}
              />
            </div>
            <div className="pointer-events-none absolute inset-3">
              {pins.map((pin, index) => (
                <button
                  key={pin.id}
                  type="button"
                  className={cn(
                    "pointer-events-auto absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white text-[10px] font-medium text-white shadow-md transition-transform hover:scale-110",
                    pin.status === "resolved" ? "bg-muted-foreground/70" : "bg-primary"
                  )}
                  style={{ left: `${(pin.x ?? 0) * 100}%`, top: `${(pin.y ?? 0) * 100}%` }}
                  title={`${pin.authorName}: ${pin.body.slice(0, 80)}`}
                  onClick={() => {
                    setActiveCommentId(pin.id)
                    setRightTab("comments")
                  }}
                >
                  {index + 1}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  )

  const rightPanelContent = (
    <>
      <Tabs value={rightTab} onValueChange={changeRightTab} className="flex h-full min-h-0 flex-col gap-0">
        <div className="border-b border-border px-2 pt-2">
          <TabsList className="grid w-full grid-cols-5 gap-0 rounded-lg bg-muted p-0.5">
            {[
              { value: "prompt", label: "Prompt" },
              { value: "section", label: "Section" },
              { value: "code", label: "Code" },
              { value: "versions", label: "Versions" },
              { value: "comments", label: "Notes" },
            ].map((t) => (
              <TabsTrigger
                key={t.value}
                value={t.value}
                className="relative rounded-md px-1 py-1.5 text-[11px] font-normal"
              >
                {t.label}
                {t.value === "comments" && unresolvedCount > 0 && (
                  <span className="ml-1 rounded-full bg-primary px-1 text-[9px] text-white">{unresolvedCount}</span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {/* PROMPT — chat-style editing window */}
        <TabsContent value="prompt" className="min-h-0 flex-1 overflow-hidden p-0">
          <div className="flex h-full min-h-0 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto p-3.5">
              <div className="flex flex-col gap-3">
                {!modelsReady && (
                  <div className="rounded-lg border border-primary/25 bg-primary/[0.04] p-3 text-[12px]">
                    <p className="text-foreground">First prompt sets up your models automatically.</p>
                    <p className="mt-1 text-muted-foreground">
                      Frami will fetch the provider&apos;s live model list and auto-select the most capable active
                      models for complex jobs. You can toggle models on/off or change roles in Settings → Models.
                    </p>
                    <Link
                      href="/app/settings/models"
                      className="mt-2 inline-flex items-center gap-1 text-primary underline underline-offset-4"
                    >
                      <RiSettings3Line className="h-3.5 w-3.5" />
                      Open Settings → Models
                    </Link>
                  </div>
                )}

                {chatVersions.length === 0 && !streaming.active && (
                  <div className="rounded-lg border border-dashed border-border p-4">
                    <p className="text-[12px] text-foreground">Start with a prompt — then keep chatting to refine.</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                      Generate a landing page, dashboard or whole system screen, then type edits like “make the
                      hero bolder”, “add testimonials below pricing” or “switch to a two-column layout”.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {[
                        "A landing page for a Nairobi salon booking service with hero, services, testimonials and a booking CTA",
                        "A dashboard for a Kenyan M-Pesa bookkeeping app with stats, a transactions table and a sidebar",
                        "An onboarding flow screen with progress, documents upload and next steps",
                      ].map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => setPromptInput(suggestion)}
                          className="rounded-full border border-border bg-background px-2.5 py-1 text-left text-[10px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                        >
                          {suggestion.length > 62 ? `${suggestion.slice(0, 62)}…` : suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {chatVersions.map((version) => {
                  const isLatest = version.id === versions[0]?.id
                  const summary =
                    version.kind === "generate"
                      ? "Generated this screen"
                      : version.kind === "section"
                        ? "Regenerated a section"
                        : version.kind === "restore"
                          ? "Restored a previous version"
                          : version.kind === "manual"
                            ? "Saved a manual change"
                            : "Applied your edit"
                  return (
                    <div key={version.id} className="flex flex-col gap-2">
                      {version.prompt && (
                        <div className="ml-8 self-end rounded-2xl rounded-br-md border border-primary/20 bg-primary/[0.07] px-3 py-2 text-[12px] leading-relaxed text-foreground">
                          {version.prompt}
                        </div>
                      )}
                      <div className="mr-3 flex items-start gap-2">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                          <RiSparklingLine className="h-3 w-3" />
                        </span>
                        <div className="min-w-0 flex-1 rounded-2xl rounded-tl-md border border-border bg-background px-3 py-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="text-[12px] text-foreground">{summary}</span>
                            <span className="text-[10px] text-muted-foreground">{formatWhen(version.createdAt)}</span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                            <span className="truncate font-mono text-[10px] text-muted-foreground">
                              {version.kind} · {version.model || "no model"}
                            </span>
                            {!isLatest && (
                              <button
                                type="button"
                                disabled={streaming.active || busy === `restore:${version.id}`}
                                onClick={() => void restoreVersion(version.id)}
                                className="text-[10px] text-primary underline underline-offset-4 disabled:opacity-40"
                              >
                                {busy === `restore:${version.id}` ? "Restoring…" : "Restore"}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}

                {streaming.active && (
                  <div className="mr-3 flex items-start gap-2">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <RiSparklingLine className="h-3 w-3 animate-pulse" />
                    </span>
                    <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-border bg-background px-3 py-2.5 text-[12px] text-muted-foreground">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
                      {streamingStatus ||
                        (streaming.mode === "section"
                          ? "Regenerating this section…"
                          : streaming.mode === "edit"
                            ? "Applying your edit…"
                            : "Designing your mockup…")}
                      <button
                        type="button"
                        onClick={cancelStream}
                        className="ml-1 text-[11px] text-muted-foreground underline underline-offset-4 hover:text-foreground"
                      >
                        Stop
                      </button>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
            </div>

            <div className="shrink-0 border-t border-border bg-card p-3">
              <label htmlFor="prompt-input" className="label-caps">
                {sections.length === 0 ? "Generate or edit this screen" : "Chat edit for this screen"}
              </label>
              <Textarea
                id="prompt-input"
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    if (!streaming.active) void submitPrompt()
                  }
                }}
                rows={3}
                maxLength={MAX_PROMPT_LENGTH}
                placeholder={
                  sections.length === 0
                    ? "A landing page for a Nairobi salon booking service with a hero, services, testimonials and booking CTA…"
                    : "Make the hero more editorial, add a testimonial section below pricing, tighten the nav…"
                }
                className="mt-1.5 max-h-40 min-h-[76px] text-[13px] leading-relaxed"
                disabled={streaming.active}
              />
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-[10px] text-muted-foreground">Enter to send · Shift+Enter new line</span>
                <Button
                  className="btn-electric h-9 px-4 text-[12px]"
                  onClick={() => void submitPrompt()}
                  disabled={streaming.active || promptInput.trim().length < 2}
                >
                  {streaming.active && streaming.mode !== "section"
                    ? "Working…"
                    : sections.length === 0
                      ? "Generate"
                      : "Send edit"}
                </Button>
              </div>
              <p className="mt-2 text-[10px] text-muted-foreground">
                Building a whole multi-file workflow or system? Use the prompt box on the project&apos;s HTML files tab.
              </p>
            </div>
          </div>
        </TabsContent>

        {/* SECTION */}
        <TabsContent value="section" className="min-h-0 flex-1 overflow-y-auto p-4">
          {!selectedSection ? (
            <div className="rounded-lg border border-dashed border-border p-4 text-[12px] text-muted-foreground">
              <p>Select a section in the outline on the left, or click a section in the preview.</p>
              {sections.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {sections.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => selectSection(s.id)}
                      className="rounded-md border border-border bg-background px-2 py-1 font-mono text-[10px] hover:border-primary/40"
                    >
                      {s.id}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="rounded-lg border border-primary/25 bg-primary/[0.04] px-3 py-2.5">
                <span className="label-caps">Selected section</span>
                <div className="mt-0.5 font-mono text-[12px] text-foreground">{selectedSection?.id}</div>
                {selectedSection?.label && (
                  <div className="truncate text-[11px] text-muted-foreground">{selectedSection.label}</div>
                )}
              </div>

              <div>
                <h3 className="label-caps">Quick actions</h3>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {QUICK_ACTIONS.map((action) => (
                    <Button
                      key={action}
                      variant="outline"
                      size="sm"
                      className="justify-start text-[12px] font-normal"
                      disabled={streaming.active}
                      onClick={() => void runSection(action, action)}
                    >
                      {action}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="section-prompt" className="label-caps">
                  Custom instruction
                </label>
                <Textarea
                  id="section-prompt"
                  value={sectionPrompt}
                  onChange={(e) => setSectionPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                      e.preventDefault()
                      if (!streaming.active) void runSection(sectionPrompt)
                    }
                  }}
                  rows={4}
                  placeholder="Turn this into a two-column split with a placeholder image on the right…"
                  className="mt-2 text-[13px]"
                  disabled={streaming.active}
                />
                <Button
                  className="btn-electric mt-3 h-9 w-full text-[12px]"
                  disabled={streaming.active || sectionPrompt.trim().length < 2}
                  onClick={() => void runSection(sectionPrompt)}
                >
                  {streaming.active && streaming.mode === "section" ? "Regenerating…" : "Regenerate section"}
                </Button>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Only this section is replaced. Every other section stays byte-identical.
                </p>
              </div>
            </div>
          )}
        </TabsContent>

        {/* CODE */}
        <TabsContent value="code" className="min-h-0 flex-1 overflow-y-auto p-4">
          <div className="flex h-full flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="label-caps">HTML</h3>
              <button
                type="button"
                className="text-[11px] text-muted-foreground underline underline-offset-4 hover:text-foreground"
                onClick={() => {
                  setCodeHtml(html)
                  setCodeCss(css)
                }}
              >
                Reset from screen
              </button>
            </div>
            <Textarea
              value={codeHtml}
              onChange={(e) => setCodeHtml(e.target.value)}
              spellCheck={false}
              className="min-h-[220px] flex-1 font-mono text-[11px] leading-relaxed"
              aria-label="Screen HTML"
            />
            <h3 className="label-caps">CSS</h3>
            <Textarea
              value={codeCss}
              onChange={(e) => setCodeCss(e.target.value)}
              spellCheck={false}
              className="min-h-[140px] flex-1 font-mono text-[11px] leading-relaxed"
              aria-label="Screen CSS"
            />
            <div className="flex items-center gap-2">
              <Button
                className="btn-electric h-9 text-[12px]"
                onClick={() => void applyCode()}
                disabled={streaming.active || busy === "code"}
              >
                {busy === "code" ? "Applying…" : "Apply"}
              </Button>
              <span className="text-[11px] text-muted-foreground">
                Validated, sanitised and saved as a manual version.
              </span>
            </div>
          </div>
        </TabsContent>

        {/* VERSIONS */}
        <TabsContent value="versions" className="min-h-0 flex-1 overflow-y-auto p-4">
          <div className="mb-3 h-[220px] overflow-hidden rounded-lg border border-border bg-muted">
            {hoverVersion ? (
              <>
                <PreviewFrame
                  designSystem={project.designSystem}
                  html={hoverVersion.html}
                  css={hoverVersion.css}
                  fidelity={fidelity}
                  thumbnail
                />
                <div className="flex items-center justify-between px-2.5 py-1.5 text-[10px] text-muted-foreground">
                  <span>Preview · {hoverVersion.kind}</span>
                  <span>{formatWhen(hoverVersion.createdAt)}</span>
                </div>
              </>
            ) : (
              <div className="flex h-full items-center justify-center text-[11px] text-muted-foreground">
                Hover a version to preview it
              </div>
            )}
          </div>
          <div className="space-y-2">
            {versions.length === 0 && (
              <p className="text-[12px] text-muted-foreground">No versions yet. Every generation, edit or manual change creates one.</p>
            )}
            {versions.map((version, index) => (
              <div
                key={version.id}
                onMouseEnter={() => setHoverVersion(version)}
                onMouseLeave={() => setHoverVersion(null)}
                className="rounded-lg border border-border p-3 transition-colors hover:border-primary/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Badge variant={index === 0 ? "default" : "secondary"} className="text-[10px]">
                      {version.kind}
                    </Badge>
                    {index === 0 && <span className="text-[10px] text-primary">Latest</span>}
                  </div>
                  <span className="text-[10px] text-muted-foreground">{formatWhen(version.createdAt)}</span>
                </div>
                {version.prompt && (
                  <p className="mt-1.5 line-clamp-2 text-[12px] text-foreground">{version.prompt}</p>
                )}
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <span className="truncate font-mono text-[10px] text-muted-foreground">
                    {version.model || "no model"}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-[11px]"
                    disabled={streaming.active || index === 0 || busy === `restore:${version.id}`}
                    onClick={() => void restoreVersion(version.id)}
                  >
                    <RiHistoryLine className="h-3 w-3" />
                    {busy === `restore:${version.id}` ? "Restoring…" : "Restore"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* COMMENTS */}
        <TabsContent value="comments" className="min-h-0 flex-1 overflow-y-auto p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="label-caps">
              Client feedback · {unresolvedCount} open
            </h3>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-[11px]"
              onClick={() => {
                void queryClient.invalidateQueries({ queryKey: ["comments", screenId] }).then(() => {
                  router.refresh()
                  toast.success("Refreshed feedback")
                })
              }}
            >
              <RiRefreshLine className="h-3 w-3" />
              Refresh
            </Button>
          </div>
          {rootComments.length === 0 ? (
            <div className="mt-3 rounded-lg border border-dashed border-border p-4 text-[12px] text-muted-foreground">
              No client comments yet. Share this project from the Share tab to collect feedback and approvals.
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              {rootComments.map((comment) => {
                const replies = comments.filter((c) => c.parentId === comment.id)
                const highlighted = activeCommentId === comment.id
                return (
                  <div
                    key={comment.id}
                    className={cn(
                      "rounded-lg border p-3",
                      highlighted ? "border-primary/50 bg-primary/[0.04]" : "border-border",
                      comment.status === "resolved" && "opacity-70"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-normal text-foreground">{comment.authorName}</span>
                      <span className="text-[10px] text-muted-foreground">{formatWhen(comment.createdAt)}</span>
                    </div>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-foreground whitespace-pre-wrap">{comment.body}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
                      {comment.sectionId && (
                        <span className="rounded border border-border px-1.5 py-0.5 font-mono">§ {comment.sectionId}</span>
                      )}
                      {comment.x !== null && comment.y !== null && (
                        <span className="rounded border border-border px-1.5 py-0.5">
                          pin {Math.round(comment.x * 100)}%, {Math.round(comment.y * 100)}%
                        </span>
                      )}
                      {comment.status === "resolved" && (
                        <span className="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-400">
                          <RiCheckLine className="h-3 w-3" /> Resolved
                        </span>
                      )}
                    </div>

                    {replies.length > 0 && (
                      <div className="mt-2.5 space-y-2 border-l-2 border-border pl-3">
                        {replies.map((reply) => (
                          <div key={reply.id}>
                            <div className="flex items-center gap-2 text-[11px]">
                              <span className="text-foreground">{reply.authorName}</span>
                              <span className="text-[10px] text-muted-foreground">{formatWhen(reply.createdAt)}</span>
                            </div>
                            <p className="text-[12px] text-muted-foreground">{reply.body}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="mt-3 flex items-center gap-2">
                      <input
                        value={replyDrafts[comment.id] ?? ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [comment.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault()
                            void addCommentAction(comment.id, "reply")
                          }
                        }}
                        placeholder="Reply as owner…"
                        className="h-8 min-w-0 flex-1 rounded-md border border-border bg-background px-2.5 text-[12px] outline-none focus:border-primary"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-2 text-[11px]"
                        disabled={busy === `reply:${comment.id}`}
                        onClick={() => void addCommentAction(comment.id, "reply")}
                      >
                        Reply
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2 text-[11px]"
                        disabled={busy === `resolve:${comment.id}` || busy === `reopen:${comment.id}`}
                        onClick={() =>
                          void addCommentAction(comment.id, comment.status === "resolved" ? "reopen" : "resolve")
                        }
                      >
                        {comment.status === "resolved" ? "Reopen" : "Resolve"}
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </>
  )

  return (
    <div className={cn("flex flex-col overflow-hidden", isMobile ? "min-h-[calc(100svh-3.5rem)]" : "h-[calc(100svh-3.5rem)] min-h-[600px]")}>
      {/* Editor top bar */}
      <div className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border bg-card px-3 py-1.5 lg:px-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={`/app/p/${project.id}`}
            className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground transition-colors hover:text-foreground"
          >
            <RiArrowLeftLine className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Project</span>
          </Link>
          <span className="text-border">/</span>
          <span className="hidden truncate text-[12px] text-muted-foreground md:inline">{project.name}</span>
          <span className="hidden text-border md:inline">/</span>
          <span className="truncate text-[13px] text-foreground">{screenName}</span>
          <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline">{screen.slug}</span>
        </div>
        <div className="flex items-center gap-3">
          <a
            href={`/api/screens/${screenId}/html`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            title="Open this pure HTML file in a new browser tab"
          >
            <RiExternalLinkLine className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">View</span>
          </a>
          <a
            href={`/api/screens/${screenId}/html?download=1`}
            download
            className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            title="Download this pure HTML file"
          >
            <RiDownload2Line className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">.html</span>
          </a>
          {streaming.active && (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-primary">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
              {streaming.mode === "section" ? "Regenerating section…" : "Generating…"}
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            {savedAt ? (
              <>
                <RiCheckLine className="h-3 w-3 text-primary" />
                Saved
              </>
            ) : (
              "Autosaves to versions"
            )}
          </span>
        </div>
      </div>

      {isMobile ? (
        <div className="flex flex-1 flex-col overflow-y-auto">
          <section className="flex h-[460px] shrink-0 flex-col overflow-hidden border-b border-border bg-muted">
            {centerPanelContent}
          </section>
          <section className="flex shrink-0 flex-col overflow-hidden border-b border-border bg-card">
            {leftPanelContent}
          </section>
          <section className="flex h-[72svh] min-h-[560px] shrink-0 flex-col overflow-hidden bg-card">
            {rightPanelContent}
          </section>
        </div>
      ) : (
        <ResizablePanelGroup className="min-h-0 flex-1">
          <ResizablePanel defaultSize="18" minSize="14" className="flex min-w-[210px] flex-col overflow-hidden bg-card">
            {leftPanelContent}
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel defaultSize="57" minSize="35" className="flex min-w-0 flex-col overflow-hidden bg-muted">
            {centerPanelContent}
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel defaultSize="25" minSize="20" className="flex min-w-[300px] flex-col overflow-hidden bg-card">
            {rightPanelContent}
          </ResizablePanel>
        </ResizablePanelGroup>
      )}
    </div>
  )
}

function IconButton({
  children,
  label,
  onClick,
  disabled,
}: {
  children: React.ReactNode
  label: string
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
    >
      {children}
    </button>
  )
}
