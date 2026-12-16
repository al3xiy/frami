"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { RiAddLine, RiArrowRightLine, RiCheckLine, RiDownload2Line, RiExternalLinkLine, RiFileCopyLine, RiMessage2Line, RiSparklingLine, RiStopCircleLine, RiTimeLine } from "@remixicon/react"
import type { CommentItem, ProjectItem, ReviewItem, ScreenItem } from "./types"
import { latestReviewForScreen } from "./types"
import { PreviewFrame } from "@/components/preview/preview-frame"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"


function detectWorkflowPrompt(prompt: string): boolean {
  const lower = prompt.toLowerCase()
  if (/\blanding page\b|\bhomepage\b|\bpricing page\b/.test(lower)) {
    // A landing page with multiple comma-separated sections is still a single screen.
    return false
  }
  if (/\bworkflow\b|\bflow\b|\bsystem\b|\bjourney\b|\bonboarding\b|\bmulti[- ]screen\b/.test(lower)) return true
  if (/→|->/.test(prompt)) return true
  const parts = prompt
    .split(/[,;\n]/)
    .map((part) => part.trim())
    .filter(Boolean)
  if (parts.length >= 3 && parts.every((part) => part.split(/\s+/).length <= 4)) return true
  return false
}

function screenNameFromPrompt(prompt: string): string {
  const lower = prompt.toLowerCase()
  if (lower.includes("landing")) return "Landing"
  if (lower.includes("dashboard")) return "Dashboard"
  if (lower.includes("pricing")) return "Pricing"
  if (lower.includes("sign up") || lower.includes("signup")) return "Sign up"
  if (lower.includes("onboarding")) return "Onboarding"
  const words = prompt
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4)
  if (words.length === 0) return "New screen"
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ").slice(0, 48)
}

function workflowNameFromPrompt(prompt: string): string {
  const lower = prompt.toLowerCase()
  if (lower.includes("salon")) return "Salon booking workflow"
  if (lower.includes("school")) return "School system workflow"
  if (lower.includes("shop") || lower.includes("commerce") || lower.includes("store")) return "Store workflow"
  if (lower.includes("hospital") || lower.includes("clinic")) return "Clinic workflow"
  const words = prompt
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
  if (words.length === 0) return "Interactive workflow"
  return `${words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")} workflow`.slice(0, 60)
}

async function consumeGenerationStream(
  url: string,
  body: unknown,
  signal: AbortSignal
): Promise<{ screenId?: string; html?: string }> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || `Request failed (${res.status})`)
  }
  if (!res.body) throw new Error("No stream received.")
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""
  let doneEvent: { screenId?: string; html?: string } | null = null
  let errorMessage: string | null = null
  const handleLine = (line: string) => {
    try {
      const event = JSON.parse(line)
      if (event.type === "done") doneEvent = event
      else if (event.type === "error") errorMessage = event.message || "Generation failed"
    } catch {
      // ignore partial line
    }
  }
  while (true) {
    const { done, value } = await reader.read()
    if (done) {
      buffer += decoder.decode()
      break
    }
    buffer += decoder.decode(value, { stream: true })
    let nl: number
    while ((nl = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, nl).trim()
      buffer = buffer.slice(nl + 1)
      if (line) handleLine(line)
    }
  }
  if (buffer.trim()) handleLine(buffer.trim())
  if (errorMessage) throw new Error(errorMessage)
  if (!doneEvent) throw new Error("The stream ended before a result arrived.")
  return doneEvent
}

function ReviewChip({ review }: { review: ReviewItem | null }) {
  if (!review) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-1 text-[11px] text-muted-foreground">
        <RiTimeLine className="h-3 w-3" />
        Awaiting review
      </span>
    )
  }
  if (review.decision === "approved") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/25 bg-emerald-600/10 px-2.5 py-1 text-[11px] text-emerald-700 dark:text-emerald-400">
        <RiCheckLine className="h-3 w-3" />
        Approved · {review.authorName}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/10 px-2.5 py-1 text-[11px] text-destructive">
      Changes requested · {review.authorName}
    </span>
  )
}

export function ScreensTab({
  project,
  screens,
  comments,
  reviews,
  hasGenerator,
  newScreenOpen,
  onNewScreenOpenChange,
}: {
  project: ProjectItem
  screens: ScreenItem[]
  comments: CommentItem[]
  reviews: ReviewItem[]
  hasGenerator: boolean
  newScreenOpen: boolean
  onNewScreenOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const [name, setName] = useState("")
  const [device, setDevice] = useState("desktop")
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [duplicating, setDuplicating] = useState<string | null>(null)
  const [promptText, setPromptText] = useState("")
  const [promptMode, setPromptMode] = useState<"auto" | "screen" | "workflow">("auto")
  const [promptBusy, setPromptBusy] = useState(false)
  const [promptError, setPromptError] = useState<string | null>(null)
  const [promptStatus, setPromptStatus] = useState<string | null>(null)
  const promptAbortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    return () => promptAbortRef.current?.abort()
  }, [])

  useEffect(() => {
    if (newScreenOpen) {
      const url = new URL(window.location.href)
      url.searchParams.delete("new")
      window.history.replaceState(null, "", url.toString())
    }
  }, [newScreenOpen])

  function resolvedPromptMode(): "screen" | "workflow" {
    if (promptMode === "screen") return "screen"
    if (promptMode === "workflow") return "workflow"
    return detectWorkflowPrompt(promptText) ? "workflow" : "screen"
  }

  function cancelPromptRun() {
    promptAbortRef.current?.abort()
  }

  async function runPrompt(e: React.FormEvent) {
    e.preventDefault()
    const prompt = promptText.trim()
    if (prompt.length < 4) {
      setPromptError("Describe the page, system or workflow you want to mock up.")
      return
    }
    if (promptBusy) return
    setPromptError(null)
    setPromptBusy(true)
    const controller = new AbortController()
    promptAbortRef.current = controller
    const mode = resolvedPromptMode()

    try {
      const name = mode === "workflow" ? workflowNameFromPrompt(prompt) : screenNameFromPrompt(prompt)
      setPromptStatus(
        mode === "workflow"
          ? `Designing one interactive HTML artifact with every workflow view…`
          : `Designing your interactive HTML artifact…`
      )
      const createRes = await fetch(`/api/projects/${project.id}/screens`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, device: "desktop" }),
      })
      const createData = await createRes.json()
      if (!createRes.ok) throw new Error(createData.error || "Could not create the HTML file.")
      const screenId = createData.screen.id as string
      await consumeGenerationStream(
        "/api/generate",
        { projectId: project.id, screenId, prompt, mode },
        controller.signal
      )
      toast.success(mode === "workflow" ? "Workflow artifact generated" : "Mockup generated")
      setPromptText("")
      setPromptStatus(null)
      router.push(`/app/p/${project.id}/s/${screenId}`)
      router.refresh()
    } catch (err) {
      if (controller.signal.aborted) {
        toast.message("Generation stopped")
      } else {
        const message = err instanceof Error ? err.message : "Generation failed"
        setPromptError(message)
        toast.error(message)
      }
    } finally {
      setPromptBusy(false)
      setPromptStatus(null)
      promptAbortRef.current = null
    }
  }

  async function createScreen(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!name.trim()) {
      setError("Give the screen a name.")
      return
    }
    setCreating(true)
    try {
      const res = await fetch(`/api/projects/${project.id}/screens`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), device }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || "Could not create the screen.")
        return
      }
      setName("")
      onNewScreenOpenChange(false)
      router.push(`/app/p/${project.id}/s/${data.screen.id}`)
    } catch {
      setError("Network error.")
    } finally {
      setCreating(false)
    }
  }

  async function duplicateScreen(screenId: string) {
    setDuplicating(screenId)
    try {
      const res = await fetch(`/api/screens/${screenId}/duplicate`, { method: "POST" })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        toast.error(data.error || "Could not duplicate the screen.")
        return
      }
      toast.success("Screen duplicated")
      router.refresh()
    } catch {
      toast.error("Network error.")
    } finally {
      setDuplicating(null)
    }
  }

  async function deleteScreen(screenId: string) {
    try {
      const res = await fetch(`/api/screens/${screenId}`, { method: "DELETE" })
      if (!res.ok) throw new Error("failed")
      toast.success("Screen deleted")
      router.refresh()
    } catch {
      toast.error("Could not delete the screen.")
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-[28px] leading-tight font-normal">HTML files</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {screens.length} pure HTML file{screens.length === 1 ? "" : "s"} in {project.name}. Each one is a
            standalone document you can download and open in a real browser.
          </p>
        </div>
        <Button className="btn-electric" onClick={() => onNewScreenOpenChange(true)}>
          <RiAddLine className="h-4 w-4" />
          New HTML file
        </Button>
      </div>

      <form onSubmit={runPrompt} className="mt-6 rounded-xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <RiSparklingLine className="h-4 w-4 text-primary" />
              <h3 className="font-display text-[24px] leading-tight font-normal">Describe what to build</h3>
            </div>
            <p className="mt-1 max-w-2xl text-[13px] text-muted-foreground">
              Describe a landing page, a full system or a workflow. Each request becomes ONE self-contained,
              fully functional HTML artifact: buttons work, forms validate, modals open and multi-step workflows
              switch views inside the same file. Download it and open it straight in a real browser.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-border p-0.5 text-[11px]">
            {([
              { id: "auto", label: "Auto" },
              { id: "screen", label: "Single screen" },
              { id: "workflow", label: "Workflow / System" },
            ] as const).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPromptMode(m.id)}
                disabled={promptBusy}
                className={cn(
                  "rounded-md px-2.5 py-1 transition-colors",
                  promptMode === m.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
        <Textarea
          value={promptText}
          onChange={(e) => setPromptText(e.target.value)}
          rows={3}
          maxLength={4000}
          disabled={promptBusy}
          placeholder="e.g. A working booking workflow for a Nairobi salon: landing, choose service, pick stylist, confirm · or: a landing page with working pricing toggle and demo form · or: a school management system with working dashboard, students, fees and settings"
          className="mt-4 text-[13px] leading-relaxed"
          aria-label="Describe the page, system or workflow to mock up"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-muted-foreground">
            {promptMode === "auto" && promptText.trim().length > 3
              ? `Detected: ${resolvedPromptMode() === "workflow" ? "workflow / system (one interactive artifact with all views)" : "single interactive artifact"}`
              : "Tip: mention workflow / system to get every view wired together in one functional HTML artifact."}
          </p>
          <div className="flex items-center gap-2">
            {promptBusy && (
              <Button type="button" variant="ghost" size="sm" onClick={cancelPromptRun}>
                <RiStopCircleLine className="h-4 w-4" />
                Cancel
              </Button>
            )}
            <Button type="submit" className="btn-electric h-10" disabled={promptBusy || promptText.trim().length < 4}>
              <RiSparklingLine className="h-4 w-4" />
              {promptBusy ? "Generating…" : "Generate mockups"}
            </Button>
          </div>
        </div>
        {promptError && <p className="mt-3 text-[12px] text-destructive">{promptError}</p>}
        {promptStatus && (
          <div className="mt-3 flex items-center gap-2 text-[12px] text-muted-foreground">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
            {promptStatus}
          </div>
        )}

      </form>

      {!hasGenerator && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/[0.04] px-5 py-4 text-[13px]">
          <span>
            No model has been selected yet. Your first prompt will fetch your provider&apos;s live model list and
            auto-select the most capable active models for complex jobs. You can toggle models or change roles any
            time.
          </span>
          <Link href="/app/settings/models" className="text-primary underline underline-offset-4">
            Open model settings
          </Link>
        </div>
      )}

      {screens.length === 0 ? (
        <div className="mt-8 flex flex-col items-start gap-4 rounded-xl border border-dashed border-border px-8 py-16 sm:items-center sm:text-center">
          <RiSparklingLine className="h-6 w-6 text-primary" />
          <h3 className="max-w-md font-display text-[28px] leading-tight font-light">
            Describe what to build above, or start with an empty HTML file.
          </h3>
          <p className="max-w-md text-[13px] text-muted-foreground">
            Every mockup is a pure, standalone HTML file in your project&apos;s design system.
          </p>
          <Button className="btn-electric" onClick={() => onNewScreenOpenChange(true)}>
            <RiAddLine className="h-4 w-4" />
            New HTML file
          </Button>
        </div>
      ) : (
        <div className="mt-7 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {screens.map((screen) => {
            const review = latestReviewForScreen(reviews, screen.id)
            const openComments = comments.filter((c) => c.screenId === screen.id && c.status === "open" && !c.parentId).length
            return (
              <div key={screen.id} className="group overflow-hidden rounded-xl border border-border bg-card">
                <Link href={`/app/p/${project.id}/s/${screen.id}`} className="block">
                  {screen.html ? (
                    <PreviewFrame
                      designSystem={project.designSystem}
                      html={screen.html}
                      css={screen.css}
                      fidelity={project.fidelity}
                      thumbnail
                    />
                  ) : (
                    <div className="flex aspect-[16/10] flex-col items-center justify-center gap-2 bg-muted text-muted-foreground">
                      <RiSparklingLine className="h-5 w-5" />
                      <span className="label-caps">Empty screen</span>
                    </div>
                  )}
                </Link>
                <div className="flex flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/app/p/${project.id}/s/${screen.id}`}
                        className="block truncate font-display text-[22px] leading-tight hover:text-primary"
                      >
                        {screen.name}
                      </Link>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                        <span className="font-mono">{screen.slug}</span>
                        <span>·</span>
                        <span>{screen.device}</span>
                      </div>
                    </div>
                    <Link
                      href={`/app/p/${project.id}/s/${screen.id}`}
                      className="mt-1 inline-flex items-center gap-1 text-[12px] text-primary"
                    >
                      Edit
                      <RiArrowRightLine className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <ReviewChip review={review} />
                    {openComments > 0 && (
                      <Badge variant="secondary" className="gap-1">
                        <RiMessage2Line className="h-3 w-3" />
                        {openComments}
                      </Badge>
                    )}
                  </div>
                  {review?.note && review.decision === "changes_requested" && (
                    <p className="rounded-md bg-destructive/5 px-3 py-2 text-[12px] text-destructive">{review.note}</p>
                  )}
                  <div className="mt-1 flex items-center gap-1.5">
                    <Button variant="outline" size="sm" asChild>
                      <a href={`/api/screens/${screen.id}/html?download=1`} download>
                        <RiDownload2Line className="h-3.5 w-3.5" />
                        .html
                      </a>
                    </Button>
                    <Button variant="ghost" size="sm" asChild>
                      <a href={`/api/screens/${screen.id}/html`} target="_blank" rel="noreferrer" title="Open pure HTML in a new tab">
                        <RiExternalLinkLine className="h-3.5 w-3.5" />
                      </a>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void duplicateScreen(screen.id)}
                      disabled={duplicating === screen.id}
                    >
                      <RiFileCopyLine className="h-3.5 w-3.5" />
                      {duplicating === screen.id ? "Duplicating…" : "Duplicate"}
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="sm" className={cn("text-muted-foreground hover:text-destructive")}>
                          Delete
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete {screen.name}?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This removes the screen, its versions, comments and flow links.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => void deleteScreen(screen.id)}
                            className="bg-destructive text-white hover:bg-destructive/90"
                          >
                            Delete screen
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Dialog open={newScreenOpen} onOpenChange={onNewScreenOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display text-[26px] font-normal">New HTML file</DialogTitle>
            <DialogDescription>
              You&apos;ll describe the page in the editor and watch it stream into a pure standalone HTML artifact.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={createScreen} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="screen-name">File name</Label>
              <Input
                id="screen-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Pricing"
                autoFocus
                disabled={creating}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Device</Label>
              <Select value={device} onValueChange={setDevice} disabled={creating}>
                <SelectTrigger className="h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="desktop">Desktop · 1440px</SelectItem>
                  <SelectItem value="tablet">Tablet · 820px</SelectItem>
                  <SelectItem value="mobile">Mobile · 390px</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {error && <p className="text-[13px] text-destructive">{error}</p>}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => onNewScreenOpenChange(false)} disabled={creating}>
                Cancel
              </Button>
              <Button type="submit" className="btn-electric" disabled={creating}>
                {creating ? "Creating…" : "Open editor"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
