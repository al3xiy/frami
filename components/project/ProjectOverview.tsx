"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { RiArrowLeftLine, RiDeleteBinLine, RiEditLine, RiMore2Line, RiRefreshLine } from "@remixicon/react"
import { toast } from "sonner"
import type { CommentItem, FlowItem, ProjectItem, ReviewItem, ScreenItem, ShareLinkItem } from "./types"
import { ScreensTab } from "./ScreensTab"
import { DesignSystemEditor } from "@/components/design/DesignSystemEditor"
import { ShareManager } from "@/components/share/ShareManager"
import { ExportPanel } from "@/components/export/ExportPanel"
import { FlowWorkspace } from "@/components/flow/FlowWorkspace"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const TABS = [
  { value: "screens", label: "HTML files" },
  { value: "flows", label: "Flows" },
  { value: "design", label: "Design system" },
  { value: "share", label: "Share" },
  { value: "export", label: "Export" },
]

export function ProjectOverview({
  project,
  screens,
  flows,
  shareLinks,
  comments,
  reviews,
  initialTab,
  initialNewScreen,
  hasGenerator,
}: {
  project: ProjectItem
  screens: ScreenItem[]
  flows: FlowItem[]
  shareLinks: ShareLinkItem[]
  comments: CommentItem[]
  reviews: ReviewItem[]
  initialTab: string
  initialNewScreen: boolean
  hasGenerator: boolean
}) {
  const router = useRouter()
  const [tab, setTab] = useState(initialTab)
  const [lastInitialTab, setLastInitialTab] = useState(initialTab)
  if (initialTab !== lastInitialTab) {
    setLastInitialTab(initialTab)
    setTab(initialTab)
  }
  const [editOpen, setEditOpen] = useState(false)
  const [name, setName] = useState(project.name)
  const [description, setDescription] = useState(project.description ?? "")
  const [saving, setSaving] = useState(false)
  const [newScreenOpen, setNewScreenOpen] = useState(initialNewScreen)

  function changeTab(value: string) {
    setTab(value)
    const url = new URL(window.location.href)
    if (value === "screens") url.searchParams.delete("tab")
    else url.searchParams.set("tab", value)
    url.searchParams.delete("new")
    window.history.replaceState(null, "", url.toString())
  }

  async function saveProject(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), description: description.trim() || null }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Could not save project.")
        return
      }
      toast.success("Project updated")
      setEditOpen(false)
      router.refresh()
    } catch {
      toast.error("Network error.")
    } finally {
      setSaving(false)
    }
  }

  async function deleteProject() {
    try {
      const res = await fetch(`/api/projects/${project.id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("failed")
      toast.success("Project deleted")
      router.push("/app")
      router.refresh()
    } catch {
      toast.error("Could not delete the project.")
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 lg:px-8 lg:py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link
            href="/app"
            className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground transition-colors hover:text-foreground"
          >
            <RiArrowLeftLine className="h-3.5 w-3.5" />
            All projects
          </Link>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-[38px] leading-[1.05] font-light tracking-[-0.02em] sm:text-[46px]">
              {project.name}
            </h1>
            <Button variant="ghost" size="icon-sm" onClick={() => setEditOpen(true)} aria-label="Edit project details">
              <RiEditLine className="h-3.5 w-3.5" />
            </Button>
          </div>
          {project.description && (
            <p className="mt-2 max-w-2xl text-[14px] text-muted-foreground">{project.description}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => router.refresh()}>
            <RiRefreshLine className="h-4 w-4" />
            Refresh
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Project menu">
                <RiMore2Line className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setEditOpen(true)}>
                <RiEditLine className="h-4 w-4" />
                Edit details
              </DropdownMenuItem>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <DropdownMenuItem variant="destructive" onSelect={(e) => e.preventDefault()}>
                    <RiDeleteBinLine className="h-4 w-4" />
                    Delete project
                  </DropdownMenuItem>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete {project.name}?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This removes all screens, versions, flows, share links and client feedback. This cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => void deleteProject()} className="bg-destructive text-white hover:bg-destructive/90">
                      Delete project
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <Tabs value={tab} onValueChange={changeTab} className="mt-8">
        <TabsList variant="line" className="h-auto w-full justify-start gap-5 overflow-x-auto border-b border-border p-0">
          {TABS.map((t) => (
            <TabsTrigger
              key={t.value}
              value={t.value}
              className="h-10 flex-none rounded-none px-0.5 text-[13px] font-normal after:bottom-[-1px]"
            >
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="screens" className="pt-6">
          <ScreensTab
            project={project}
            screens={screens}
            comments={comments}
            reviews={reviews}
            hasGenerator={hasGenerator}
            newScreenOpen={newScreenOpen}
            onNewScreenOpenChange={setNewScreenOpen}
          />
        </TabsContent>

        <TabsContent value="flows" className="pt-6">
          <FlowWorkspace
            projectId={project.id}
            screens={screens}
            flows={flows}
            designSystem={project.designSystem}
            fidelity={project.fidelity}
          />
        </TabsContent>

        <TabsContent value="design" className="pt-6">
          <DesignSystemEditor
            projectId={project.id}
            designSystem={project.designSystem}
            fidelity={project.fidelity}
            previewScreen={screens.find((s) => s.html) ?? null}
          />
        </TabsContent>

        <TabsContent value="share" className="pt-6">
          <ShareManager projectId={project.id} screens={screens} links={shareLinks} comments={comments} reviews={reviews} />
        </TabsContent>

        <TabsContent value="export" className="pt-6">
          <ExportPanel project={project} screens={screens} />
        </TabsContent>
      </Tabs>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display text-[26px] font-normal">Project details</DialogTitle>
            <DialogDescription>Update the name and the context given to the AI on every prompt.</DialogDescription>
          </DialogHeader>
          <form onSubmit={saveProject} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-name">Name</Label>
              <Input id="edit-name" value={name} onChange={(e) => setName(e.target.value)} disabled={saving} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-desc">Description / context</Label>
              <Textarea
                id="edit-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={5}
                placeholder="Market, audience, tone, local context (e.g. Kenyan names, KES, M-Pesa)…"
                disabled={saving}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setEditOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" className="btn-electric" disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
