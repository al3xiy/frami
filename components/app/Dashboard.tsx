"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { RiAddLine, RiArrowRightLine, RiMessage2Line } from "@remixicon/react"
import { toast } from "sonner"
import type { DesignSystem } from "@/lib/design/schema"
import { PreviewFrame } from "@/components/preview/preview-frame"
import { Button } from "@/components/ui/button"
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

export type DashboardProject = {
  id: string
  name: string
  description: string | null
  fidelity: string
  designSystem: DesignSystem
  updatedAt: string
  screenCount: number
  pendingComments: number
  firstScreen: { id: string; name: string; html: string; css: string } | null
}

function formatRelative(iso: string) {
  const date = new Date(iso)
  const diff = Date.now() - date.getTime()
  const mins = Math.round(diff / 60000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days}d ago`
  return date.toLocaleDateString()
}

export function Dashboard({
  projects,
  initialCreateOpen,
}: {
  projects: DashboardProject[]
  initialCreateOpen: boolean
}) {
  const router = useRouter()
  const [createOpen, setCreateOpen] = useState(initialCreateOpen)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function createProject(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (name.trim().length < 1) {
      setError("Give your project a name.")
      return
    }
    setSaving(true)
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), description: description.trim() || null }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || "Could not create the project.")
        return
      }
      toast.success("Project created")
      setCreateOpen(false)
      setName("")
      setDescription("")
      router.push(`/app/p/${data.project.id}`)
      router.refresh()
    } catch {
      setError("Network error. Try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10 lg:px-8 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="label-caps">Workspace</p>
          <h1 className="mt-2 font-display text-[42px] leading-[1.05] font-light tracking-[-0.02em] sm:text-[52px]">
            Projects
          </h1>
          <p className="mt-3 max-w-xl text-[14px] text-muted-foreground">
            Every project holds screens, flows, a design system and client feedback.
          </p>
        </div>
        <Button className="btn-electric" onClick={() => setCreateOpen(true)}>
          <RiAddLine className="h-4 w-4" />
          New project
        </Button>
      </div>

      {projects.length === 0 ? (
        <div className="mt-16 flex flex-col items-start gap-5 rounded-xl border border-dashed border-border px-8 py-16 sm:items-center sm:text-center">
          <span className="label-caps">Empty canvas</span>
          <h2 className="max-w-md font-display text-[30px] leading-[1.12] font-light">
            Start with the screen you need to win the client.
          </h2>
          <p className="max-w-md text-[14px] text-muted-foreground">
            Create a project, describe the page, and share a private link when it looks right.
          </p>
          <Button className="btn-electric mt-1" onClick={() => setCreateOpen(true)}>
            <RiAddLine className="h-4 w-4" />
            Create your first project
          </Button>
        </div>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <Link
              key={project.id}
              href={`/app/p/${project.id}`}
              className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_50px_-34px_rgba(0,0,0,0.4)]"
            >
              <div className="relative border-b border-border bg-muted">
                {project.firstScreen && project.firstScreen.html ? (
                  <PreviewFrame
                    designSystem={project.designSystem}
                    html={project.firstScreen.html}
                    css={project.firstScreen.css}
                    fidelity={project.fidelity}
                    thumbnail
                    className="transition-opacity duration-200 group-hover:opacity-95"
                  />
                ) : (
                  <div className="flex aspect-[16/10] items-center justify-center bg-muted">
                    <span className="label-caps">No screens yet</span>
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col gap-2 p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-display text-[24px] leading-tight font-normal">{project.name}</h2>
                  <RiArrowRightLine className="mt-1.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-1 group-hover:text-primary" />
                </div>
                {project.description && (
                  <p className="line-clamp-2 text-[13px] text-muted-foreground">{project.description}</p>
                )}
                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-3 text-[11px] text-muted-foreground">
                  <span>
                    {project.screenCount} screen{project.screenCount === 1 ? "" : "s"}
                  </span>
                  {project.pendingComments > 0 && (
                    <span className="inline-flex items-center gap-1 text-primary">
                      <RiMessage2Line className="h-3.5 w-3.5" />
                      {project.pendingComments} open comment{project.pendingComments === 1 ? "" : "s"}
                    </span>
                  )}
                  <span className="ml-auto">{formatRelative(project.updatedAt)}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display text-[28px] font-normal">New project</DialogTitle>
            <DialogDescription>
              Name the product or client. You can change the design system once it&apos;s created.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={createProject} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="project-name">Project name</Label>
              <Input
                id="project-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Kijani Ledger"
                autoFocus
                disabled={saving}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="project-desc">What is it? (optional)</Label>
              <Textarea
                id="project-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="M-Pesa reconciliation and bookkeeping for Kenyan SMEs. Mention Kenyan context, KES and local names where useful."
                rows={4}
                disabled={saving}
              />
            </div>
            {error && <p className="text-[13px] text-destructive">{error}</p>}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" className="btn-electric" disabled={saving}>
                {saving ? "Creating…" : "Create project"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
