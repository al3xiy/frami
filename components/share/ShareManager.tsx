"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import {
  RiCheckLine,
  RiCloseLine,
  RiFileCopyLine,
  RiExternalLinkLine,
  RiLockLine,
  RiMessage2Line,
  RiTimeLine,
} from "@remixicon/react"
import type { CommentItem, ReviewItem, ScreenItem, ShareLinkItem } from "@/components/project/types"
import { latestReviewForScreen } from "@/components/project/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"

function isExpired(iso: string | null) {
  if (!iso) return false
  return new Date(iso).getTime() < Date.now()
}

export function ShareManager({
  projectId,
  screens,
  links: initialLinks,
  comments,
  reviews,
}: {
  projectId: string
  screens: ScreenItem[]
  links: ShareLinkItem[]
  comments: CommentItem[]
  reviews: ReviewItem[]
}) {
  const [links, setLinks] = useState<ShareLinkItem[]>(initialLinks)
  const [scope, setScope] = useState<"project" | "screen">("project")
  const [screenId, setScreenId] = useState<string>(screens[0]?.id ?? "")
  const [password, setPassword] = useState("")
  const [expiresAt, setExpiresAt] = useState("")
  const [allowComments, setAllowComments] = useState(true)
  const [creating, setCreating] = useState(false)
  const [origin, setOrigin] = useState("")
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only origin value
    setOrigin(window.location.origin)
  }, [])

  function shareUrl(token: string) {
    const base = origin || (typeof window !== "undefined" ? window.location.origin : "")
    return `${base}/p/${token}`
  }

  async function createLink(e: React.FormEvent) {
    e.preventDefault()
    if (scope === "screen" && !screenId) {
      toast.error("Choose a screen to share.")
      return
    }
    setCreating(true)
    try {
      const res = await fetch(`/api/projects/${projectId}/shares`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scope,
          screenId: scope === "screen" ? screenId : null,
          password: password.trim() || null,
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
          allowComments,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Could not create the share link.")
        return
      }
      const l = data.link
      setLinks((prev) => [
        {
          id: l.id,
          token: l.token,
          scope: l.scope,
          screenId: l.screenId,
          hasPassword: Boolean(l.passwordHash) || Boolean(password.trim()),
          expiresAt: l.expiresAt,
          allowComments: l.allowComments,
          revokedAt: l.revokedAt,
          createdAt: l.createdAt,
        },
        ...prev,
      ])
      setPassword("")
      setExpiresAt("")
      toast.success("Share link created")
    } catch {
      toast.error("Network error.")
    } finally {
      setCreating(false)
    }
  }

  async function copyLink(token: string) {
    try {
      await navigator.clipboard.writeText(shareUrl(token))
      toast.success("Link copied")
    } catch {
      toast.error("Could not copy to clipboard.")
    }
  }

  async function patchLink(id: string, patch: Record<string, unknown>) {
    setBusyId(id)
    try {
      const res = await fetch(`/api/share-links/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Could not update the link.")
        return
      }
      setLinks((prev) =>
        prev.map((l) =>
          l.id === id
            ? {
                ...l,
                revokedAt: data.link.revokedAt,
                allowComments: data.link.allowComments,
                expiresAt: data.link.expiresAt,
              }
            : l
        )
      )
      toast.success("Link updated")
    } catch {
      toast.error("Network error.")
    } finally {
      setBusyId(null)
    }
  }

  async function deleteLink(id: string) {
    setBusyId(id)
    try {
      const res = await fetch(`/api/share-links/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("failed")
      setLinks((prev) => prev.filter((l) => l.id !== id))
      toast.success("Link deleted")
    } catch {
      toast.error("Could not delete the link.")
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      <section className="rounded-xl border border-border bg-card p-6">
        <h2 className="font-display text-[28px] font-normal">New share link</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Clients open a private link — no account needed. Optionally lock it with a password or expiry.
        </p>
        <form onSubmit={createLink} className="mt-5 flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label>Share scope</Label>
            <Select value={scope} onValueChange={(v) => setScope(v as "project" | "screen")}>
              <SelectTrigger className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="project">Whole project</SelectItem>
                <SelectItem value="screen">One screen</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {scope === "screen" && (
            <div className="flex flex-col gap-2">
              <Label>Screen</Label>
              <Select value={screenId} onValueChange={setScreenId}>
                <SelectTrigger className="h-10 w-full">
                  <SelectValue placeholder="Choose a screen" />
                </SelectTrigger>
                <SelectContent>
                  {screens.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="share-password">Password (optional)</Label>
            <Input
              id="share-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Leave blank for no password"
              maxLength={128}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="share-expiry">Expires (optional)</Label>
            <Input
              id="share-expiry"
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
            />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5">
            <div>
              <div className="text-[13px]">Allow comments &amp; approvals</div>
              <div className="text-[11px] text-muted-foreground">Clients can drop pins and approve screens.</div>
            </div>
            <Switch checked={allowComments} onCheckedChange={setAllowComments} aria-label="Allow comments" />
          </div>
          <Button type="submit" className="btn-electric w-full" disabled={creating}>
            {creating ? "Creating…" : "Create share link"}
          </Button>
        </form>

        {screens.length > 0 && (
          <div className="mt-7 border-t border-border pt-5">
            <h3 className="label-caps">Review status</h3>
            <div className="mt-3 space-y-2">
              {screens.map((screen) => {
                const review = latestReviewForScreen(reviews, screen.id)
                const open = comments.filter((c) => c.screenId === screen.id && c.status === "open" && !c.parentId).length
                return (
                  <div key={screen.id} className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="truncate">{screen.name}</span>
                    <div className="flex items-center gap-2">
                      {open > 0 && (
                        <span className="inline-flex items-center gap-1 text-muted-foreground">
                          <RiMessage2Line className="h-3 w-3" />
                          {open}
                        </span>
                      )}
                      {!review && <Badge variant="outline">Pending</Badge>}
                      {review?.decision === "approved" && (
                        <Badge variant="secondary" className="gap-1 text-emerald-700 dark:text-emerald-400">
                          <RiCheckLine className="h-3 w-3" />
                          Approved
                        </Badge>
                      )}
                      {review?.decision === "changes_requested" && (
                        <Badge variant="destructive">Changes</Badge>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </section>

      <section>
        <h2 className="font-display text-[28px] font-normal">Active links</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          {links.length} link{links.length === 1 ? "" : "s"}. Revoked or expired links stop working immediately.
        </p>
        {links.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-border px-6 py-12 text-center text-[13px] text-muted-foreground">
            No share links yet. Create one on the left when you&apos;re ready for feedback.
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {links.map((link) => {
              const revoked = Boolean(link.revokedAt)
              const expired = isExpired(link.expiresAt)
              const screen = link.screenId ? screens.find((s) => s.id === link.screenId) : null
              return (
                <div key={link.id} className="rounded-xl border border-border bg-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={revoked ? "destructive" : "secondary"}>
                        {revoked ? "Revoked" : expired ? "Expired" : "Active"}
                      </Badge>
                      <span className="text-[13px]">
                        {link.scope === "screen" ? `Screen · ${screen?.name ?? "Unknown"}` : "Whole project"}
                      </span>
                      {link.hasPassword && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                          <RiLockLine className="h-3 w-3" />
                          Password
                        </span>
                      )}
                      {link.expiresAt && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                          <RiTimeLine className="h-3 w-3" />
                          {expired ? "Expired" : "Expires"} {new Date(link.expiresAt).toLocaleString()}
                        </span>
                      )}
                    </div>
                    <div className="flex gap-1.5">
                      {!revoked && !expired && (
                        <>
                          <Button variant="outline" size="sm" onClick={() => void copyLink(link.token)}>
                            <RiFileCopyLine className="h-3.5 w-3.5" />
                            Copy
                          </Button>
                          <Button variant="ghost" size="sm" asChild>
                            <a href={`/p/${link.token}`} target="_blank" rel="noreferrer">
                              <RiExternalLinkLine className="h-3.5 w-3.5" />
                              Open
                            </a>
                          </Button>
                        </>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busyId === link.id}
                        onClick={() => void patchLink(link.id, { revoked: !revoked })}
                      >
                        {revoked ? "Restore" : "Revoke"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busyId === link.id}
                        onClick={() => void deleteLink(link.id)}
                        aria-label="Delete link"
                      >
                        <RiCloseLine className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2">
                    <code className="min-w-0 flex-1 truncate font-mono text-[12px] text-muted-foreground">
                      {shareUrl(link.token)}
                    </code>
                    <span className="text-[11px] text-muted-foreground">
                      Comments {link.allowComments ? "on" : "off"}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
