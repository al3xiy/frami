"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { RiAddLine, RiArrowRightLine, RiCheckLine, RiFileCopyLine, RiMessage2Line, RiSparklingLine, RiTimeLine } from "@remixicon/react"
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

  useEffect(() => {
    if (newScreenOpen) {
      const url = new URL(window.location.href)
      url.searchParams.delete("new")
      window.history.replaceState(null, "", url.toString())
    }
  }, [newScreenOpen])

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
          <h2 className="font-display text-[28px] leading-tight font-normal">Screens</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {screens.length} screen{screens.length === 1 ? "" : "s"} in {project.name}.
          </p>
        </div>
        <Button className="btn-electric" onClick={() => onNewScreenOpenChange(true)}>
          <RiAddLine className="h-4 w-4" />
          New screen
        </Button>
      </div>

      {!hasGenerator && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/[0.04] px-5 py-4 text-[13px]">
          <span>
            No generator model is configured yet. You can create screens, but generation stays disabled until you pick
            one.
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
            Create a screen, then describe what it should show.
          </h3>
          <p className="max-w-md text-[13px] text-muted-foreground">
            Each screen is plain HTML/CSS rendered in your project&apos;s design system.
          </p>
          <Button className="btn-electric" onClick={() => onNewScreenOpenChange(true)}>
            <RiAddLine className="h-4 w-4" />
            New screen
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
            <DialogTitle className="font-display text-[26px] font-normal">New screen</DialogTitle>
            <DialogDescription>
              You&apos;ll describe the page in the editor and watch it stream into the preview.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={createScreen} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="screen-name">Screen name</Label>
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
