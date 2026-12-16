"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import {
  RiCheckLine,
  RiCloseCircleLine,
  RiCloseLine,
  RiDownload2Line,
  RiMessage2Line,
  RiPlayLine,
  RiRefreshLine,
  RiSendPlane2Line,
  RiThumbUpLine,
} from "@remixicon/react"
import type { DesignSystem } from "@/lib/design/schema"
import type { CommentItem, ReviewItem, ScreenItem } from "@/components/project/types"
import { PreviewFrame } from "@/components/preview/preview-frame"
import { scanSections } from "@/lib/html/sections"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const DEVICES = [
  { id: "desktop", label: "Desktop", width: 1440 },
  { id: "tablet", label: "Tablet", width: 820 },
  { id: "mobile", label: "Mobile", width: 390 },
] as const

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
}

export function PublicViewer({
  token,
  project,
  screens,
  initialComments,
  initialReviews,
  link,
}: {
  token: string
  project: { name: string; description: string | null; designSystem: DesignSystem; fidelity: string }
  screens: ScreenItem[]
  initialComments: CommentItem[]
  initialReviews: ReviewItem[]
  link: { scope: string; allowComments: boolean }
}) {
  const [currentScreenId, setCurrentScreenId] = useState(screens[0]?.id ?? "")
  const [device, setDevice] = useState<string>("desktop")
  const [comments, setComments] = useState<CommentItem[]>(initialComments)
  const [reviews, setReviews] = useState<ReviewItem[]>(initialReviews)
  const [authorName, setAuthorName] = useState("")
  const [commentMode, setCommentMode] = useState(false)
  const [pinDraft, setPinDraft] = useState<{ x: number; y: number } | null>(null)
  const [sectionDraft, setSectionDraft] = useState<string>("")
  const [bodyDraft, setBodyDraft] = useState("")
  const [posting, setPosting] = useState(false)
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({})
  const [replyOpen, setReplyOpen] = useState<string | null>(null)
  const [reviewNote, setReviewNote] = useState("")
  const [reviewing, setReviewing] = useState(false)
  const [flowPlay, setFlowPlay] = useState(false)
  const [history, setHistory] = useState<string[]>([])
  const [activePinId, setActivePinId] = useState<string | null>(null)
  const previewWrapperRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem("frami_comment_name")
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore saved reviewer name after hydration
      if (stored) setAuthorName(stored)
    } catch {
      // ignore
    }
  }, [])

  const currentScreen = screens.find((s) => s.id === currentScreenId) ?? screens[0] ?? null
  const deviceWidth = DEVICES.find((d) => d.id === device)?.width ?? 1440
  const sections = useMemo(() => (currentScreen ? scanSections(currentScreen.html).map((s) => s.id) : []), [currentScreen])

  const screenComments = comments.filter((c) => c.screenId === currentScreen?.id)
  const rootComments = screenComments.filter((c) => !c.parentId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const pins = rootComments.filter((c) => c.x !== null && c.y !== null)
  const screenReviews = reviews
    .filter((r) => r.screenId === currentScreen?.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const latestReview = screenReviews[0] ?? null

  const saveName = useCallback((value: string) => {
    setAuthorName(value)
    try {
      window.localStorage.setItem("frami_comment_name", value)
    } catch {
      // ignore
    }
  }, [])

  function switchScreen(id: string) {
    setCurrentScreenId(id)
    const target = screens.find((s) => s.id === id)
    if (flowPlay && target) setHistory((prev) => [...prev, target.name].slice(-6))
    setPinDraft(null)
    setSectionDraft("")
  }

  function handleNavigate(slug: string) {
    const target = screens.find((s) => s.slug === slug)
    if (!target) {
      toast.error(`No screen named "${slug}" in this preview.`)
      return
    }
    switchScreen(target.id)
  }

  function startFlowPlay() {
    const first = screens[0]
    if (!first) return
    setCurrentScreenId(first.id)
    setHistory([first.name])
    setFlowPlay(true)
    setCommentMode(false)
    setPinDraft(null)
  }

  function restartFlow() {
    const first = screens[0]
    if (!first) return
    setCurrentScreenId(first.id)
    setHistory([first.name])
  }

  function onPreviewClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!commentMode || flowPlay) return
    const rect = previewWrapperRef.current?.getBoundingClientRect()
    if (!rect) return
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height))
    setPinDraft({ x, y })
    setBodyDraft("")
  }

  async function postComment(parentId?: string) {
    if (!currentScreen) return
    if (!link.allowComments) {
      toast.error("Comments are turned off for this link.")
      return
    }
    const name = authorName.trim()
    if (!name) {
      toast.error("Add your name first.")
      return
    }
    const body = (parentId ? replyDrafts[parentId] ?? "" : bodyDraft).trim()
    if (!body) {
      toast.error("Write a comment first.")
      return
    }
    setPosting(true)
    try {
      const res = await fetch(`/api/public/${token}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          screenId: currentScreen.id,
          authorName: name,
          body,
          x: parentId ? null : (pinDraft?.x ?? null),
          y: parentId ? null : (pinDraft?.y ?? null),
          sectionId: parentId ? null : sectionDraft || null,
          parentId: parentId ?? null,
          website: "",
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Could not post comment.")
        return
      }
      if (data.comment) {
        setComments((prev) => [...prev, { ...data.comment, createdAt: new Date(data.comment.createdAt).toISOString() }])
      }
      if (parentId) {
        setReplyDrafts((prev) => ({ ...prev, [parentId]: "" }))
        setReplyOpen(null)
      } else {
        setBodyDraft("")
        setPinDraft(null)
        setSectionDraft("")
        setCommentMode(false)
      }
      toast.success("Comment posted")
    } catch {
      toast.error("Network error.")
    } finally {
      setPosting(false)
    }
  }

  async function postReview(decision: "approved" | "changes_requested") {
    if (!currentScreen) return
    const name = authorName.trim()
    if (!name) {
      toast.error("Add your name first.")
      return
    }
    if (decision === "changes_requested" && !reviewNote.trim()) {
      toast.error("Add a short note about what should change.")
      return
    }
    setReviewing(true)
    try {
      const res = await fetch(`/api/public/${token}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          screenId: currentScreen.id,
          authorName: name,
          decision,
          note: reviewNote.trim() || null,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Could not send your review.")
        return
      }
      setReviews((prev) => [...prev, { ...data.review, createdAt: new Date(data.review.createdAt).toISOString() }])
      setReviewNote("")
      toast.success(decision === "approved" ? "Screen approved" : "Change request sent")
    } catch {
      toast.error("Network error.")
    } finally {
      setReviewing(false)
    }
  }

  if (!currentScreen) {
    return (
      <main className="flex min-h-svh items-center justify-center px-6 text-center">
        <p className="text-[14px] text-muted-foreground">No screens have been shared on this link yet.</p>
      </main>
    )
  }

  return (
    <div className="flex h-svh flex-col overflow-hidden bg-background">
      {/* Header */}
      <header className="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3 py-2 lg:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="max-w-[42vw] truncate font-display text-[20px] leading-none sm:text-[22px] lg:max-w-none">{project.name}</span>
          <span className="hidden truncate text-[11px] text-muted-foreground md:inline">Client preview · read-only</span>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <div className="hidden items-center gap-1 rounded-md border border-border p-0.5 sm:flex">
            {DEVICES.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDevice(d.id)}
                className={cn(
                  "rounded px-2 py-1 text-[11px] transition-colors",
                  device === d.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {d.label}
              </button>
            ))}
          </div>
          <a
            href={`/api/public/${token}/html?screenId=${currentScreen.id}`}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-[12px] text-foreground transition-colors hover:bg-accent"
            title="Download this mockup as a pure HTML file"
          >
            <RiDownload2Line className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">HTML</span>
          </a>
          <Button variant="outline" size="sm" onClick={() => (flowPlay ? setFlowPlay(false) : startFlowPlay())}>
            {flowPlay ? (
              <>
                <RiCloseLine className="h-3.5 w-3.5" />
                Exit play
              </>
            ) : (
              <>
                <RiPlayLine className="h-3.5 w-3.5" />
                Play flow
              </>
            )}
          </Button>
          {link.allowComments && (
            <Button
              variant={commentMode ? "default" : "outline"}
              size="sm"
              className={commentMode ? "btn-electric h-8" : ""}
              onClick={() => {
                setCommentMode((v) => !v)
                if (flowPlay) setFlowPlay(false)
              }}
            >
              <RiMessage2Line className="h-3.5 w-3.5" />
              {commentMode ? "Click screen to pin" : "Comment"}
            </Button>
          )}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Preview column */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card/70 px-3 py-2">
            <div className="flex max-w-full flex-wrap items-center gap-1">
              {screens.map((s) => {
                const hasApproved = reviews.some((r) => r.screenId === s.id && r.decision === "approved")
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => switchScreen(s.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] transition-colors",
                      s.id === currentScreen.id
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}
                  >
                    {s.name}
                    {hasApproved && <RiCheckLine className="h-3 w-3" />}
                  </button>
                )
              })}
            </div>
            {flowPlay && (
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <span className="hidden sm:inline">{history.join(" / ")}</span>
                <button
                  type="button"
                  onClick={restartFlow}
                  className="inline-flex items-center gap-1 text-primary underline underline-offset-4"
                >
                  <RiRefreshLine className="h-3 w-3" />
                  Restart
                </button>
              </div>
            )}
          </div>

          <div className="relative min-h-0 flex-1 overflow-hidden bg-muted p-3">
            <div className="relative h-full w-full overflow-hidden rounded-lg border border-border bg-white">
              <div ref={previewWrapperRef} className="absolute inset-0">
                <PreviewFrame
                  designSystem={project.designSystem}
                  html={currentScreen.html}
                  css={currentScreen.css}
                  fidelity={project.fidelity}
                  deviceWidth={deviceWidth}
                  zoom="fit"
                  onNavigate={handleNavigate}
                />
              </div>
              {commentMode && link.allowComments && (
                <div
                  className="absolute inset-0 z-20 cursor-crosshair bg-primary/[0.04]"
                  onClick={onPreviewClick}
                  title="Click anywhere to drop a pin comment"
                >
                  {pinDraft && (
                    <span
                      className="pointer-events-none absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-primary text-[10px] font-medium text-white shadow"
                      style={{ left: `${pinDraft.x * 100}%`, top: `${pinDraft.y * 100}%` }}
                    >
                      +
                    </span>
                  )}
                  <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 rounded-full bg-charcoal-900/90 px-3 py-1 text-[11px] text-sand-100">
                    Click to drop a pin, then write your note →
                  </div>
                </div>
              )}
              {!commentMode && link.allowComments && (
                <div className="pointer-events-none absolute inset-0 z-10">
                  {pins.map((pin, index) => (
                    <button
                      key={pin.id}
                      type="button"
                      onClick={() => {
                        setActivePinId(pin.id)
                        setFlowPlay(false)
                      }}
                      className={cn(
                        "pointer-events-auto absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white text-[10px] font-medium text-white shadow-md transition-transform hover:scale-110",
                        pin.status === "resolved" ? "bg-muted-foreground/70" : "bg-primary",
                        activePinId === pin.id && "ring-2 ring-primary ring-offset-2"
                      )}
                      style={{ left: `${(pin.x ?? 0) * 100}%`, top: `${(pin.y ?? 0) * 100}%` }}
                      title={`${pin.authorName}: ${pin.body.slice(0, 80)}`}
                    >
                      {index + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Feedback sidebar */}
        <aside className="flex max-h-[42svh] w-full shrink-0 flex-col border-t border-border bg-card lg:max-h-none lg:w-[370px] lg:border-t-0 lg:border-l">
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div>
              <span className="label-caps">Feedback</span>
              <div className="text-[13px] text-foreground">{currentScreen.name}</div>
            </div>
            <div className="text-right">
              {!latestReview && <Badge variant="outline">Awaiting review</Badge>}
              {latestReview?.decision === "approved" && (
                <Badge variant="secondary" className="gap-1 text-emerald-700 dark:text-emerald-400">
                  <RiCheckLine className="h-3 w-3" />
                  Approved
                </Badge>
              )}
              {latestReview?.decision === "changes_requested" && (
                <Badge variant="destructive">Changes requested</Badge>
              )}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {/* Name */}
            <div className="mb-4 flex flex-col gap-1.5">
              <label htmlFor="reviewer-name" className="label-caps">
                Your name
              </label>
              <Input
                id="reviewer-name"
                value={authorName}
                onChange={(e) => saveName(e.target.value)}
                placeholder="Amina W."
                maxLength={80}
                className="h-9 text-[13px]"
              />
            </div>

            {/* New comment */}
            {link.allowComments && (
              <div className="mb-5 rounded-lg border border-border p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] text-foreground">
                    {pinDraft ? `Pin at ${Math.round(pinDraft.x * 100)}%, ${Math.round(pinDraft.y * 100)}%` : "Leave a comment"}
                  </span>
                  {pinDraft && (
                    <button
                      type="button"
                      onClick={() => setPinDraft(null)}
                      className="text-[11px] text-muted-foreground underline underline-offset-4"
                    >
                      Clear pin
                    </button>
                  )}
                </div>
                <Textarea
                  value={bodyDraft}
                  onChange={(e) => setBodyDraft(e.target.value)}
                  rows={3}
                  maxLength={2000}
                  placeholder="What do you think of this screen? Click the canvas to pin a spot first if you like."
                  className="mt-2 text-[13px]"
                />
                <div className="mt-2 flex items-center gap-2">
                  <select
                    value={sectionDraft}
                    onChange={(e) => setSectionDraft(e.target.value)}
                    className="h-8 min-w-0 flex-1 rounded-md border border-border bg-background px-2 text-[11px] outline-none"
                    aria-label="Attach to section (optional)"
                  >
                    <option value="">Whole screen (no section)</option>
                    {sections.map((id) => (
                      <option key={id} value={id}>
                        Section: {id}
                      </option>
                    ))}
                  </select>
                  <Button
                    size="sm"
                    className="btn-electric h-8 px-3 text-[12px]"
                    disabled={posting || bodyDraft.trim().length === 0}
                    onClick={() => void postComment()}
                  >
                    <RiSendPlane2Line className="h-3.5 w-3.5" />
                    Post
                  </Button>
                </div>
                <p className="mt-2 text-[10px] text-muted-foreground">
                  Tip: press the Comment button above and click the preview to drop a pin.
                </p>
              </div>
            )}

            {/* Approval */}
            <div className="mb-5 rounded-lg border border-border p-3">
              <div className="text-[12px] font-normal text-foreground">Your decision on this screen</div>
              <Textarea
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                rows={2}
                placeholder="Optional note (required for change requests)…"
                className="mt-2 text-[12px]"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  className="btn-electric h-8 px-3 text-[12px]"
                  disabled={reviewing}
                  onClick={() => void postReview("approved")}
                >
                  <RiThumbUpLine className="h-3.5 w-3.5" />
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 px-3 text-[12px]"
                  disabled={reviewing}
                  onClick={() => void postReview("changes_requested")}
                >
                  <RiCloseCircleLine className="h-3.5 w-3.5" />
                  Request changes
                </Button>
              </div>
              {latestReview && (
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Last review: {latestReview.decision === "approved" ? "Approved" : "Changes requested"} by{" "}
                  {latestReview.authorName} · {formatWhen(latestReview.createdAt)}
                  {latestReview.note ? ` — “${latestReview.note}”` : ""}
                </p>
              )}
            </div>

            {/* Comment list */}
            {link.allowComments && (
              <div>
                <h3 className="label-caps">Comments · {rootComments.length}</h3>
                {rootComments.length === 0 ? (
                  <p className="mt-2 text-[12px] text-muted-foreground">
                    No comments yet on this screen. Click the preview to pin a note.
                  </p>
                ) : (
                  <div className="mt-2 space-y-2.5">
                    {rootComments.map((comment, index) => {
                      const replies = screenComments
                        .filter((c) => c.parentId === comment.id)
                        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
                      const isActive = activePinId === comment.id
                      return (
                        <div
                          key={comment.id}
                          className={cn(
                            "rounded-lg border p-3",
                            isActive ? "border-primary/50 bg-primary/[0.04]" : "border-border",
                            comment.status === "resolved" && "opacity-70"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 text-[12px] text-foreground">
                              {comment.x !== null && (
                                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] text-white">
                                  {pins.findIndex((p) => p.id === comment.id) >= 0 ? pins.findIndex((p) => p.id === comment.id) + 1 : index + 1}
                                </span>
                              )}
                              {comment.authorName}
                            </span>
                            <span className="text-[10px] text-muted-foreground">{formatWhen(comment.createdAt)}</span>
                          </div>
                          <p className="mt-1.5 text-[12px] leading-relaxed whitespace-pre-wrap text-foreground">{comment.body}</p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
                            {comment.sectionId && <span className="rounded border border-border px-1.5 py-0.5 font-mono">§ {comment.sectionId}</span>}
                            {comment.status === "resolved" && (
                              <span className="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-400">
                                <RiCheckLine className="h-3 w-3" /> Resolved
                              </span>
                            )}
                          </div>
                          {replies.length > 0 && (
                            <div className="mt-2 space-y-2 border-l-2 border-border pl-3">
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
                          {replyOpen === comment.id ? (
                            <div className="mt-2.5 flex items-center gap-2">
                              <Input
                                value={replyDrafts[comment.id] ?? ""}
                                onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [comment.id]: e.target.value }))}
                                placeholder="Write a reply…"
                                className="h-8 text-[12px]"
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault()
                                    void postComment(comment.id)
                                  }
                                }}
                              />
                              <Button
                                size="sm"
                                className="h-8 px-2 text-[11px]"
                                disabled={posting}
                                onClick={() => void postComment(comment.id)}
                              >
                                Send
                              </Button>
                            </div>
                          ) : (
                            comment.status === "open" && (
                              <button
                                type="button"
                                onClick={() => setReplyOpen(comment.id)}
                                className="mt-2 text-[11px] text-primary underline underline-offset-4"
                              >
                                Reply
                              </button>
                            )
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {!link.allowComments && (
              <p className="rounded-lg border border-dashed border-border p-3 text-[12px] text-muted-foreground">
                Comments are turned off for this share link. You can still approve a screen or request changes.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
