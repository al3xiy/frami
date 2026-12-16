"use client"

import { useState } from "react"
import { toast } from "sonner"
import { RiCodeSSlashLine, RiDownload2Line, RiExternalLinkLine, RiFileTextLine, RiSparklingLine } from "@remixicon/react"
import type { ProjectItem, ScreenItem } from "@/components/project/types"
import { buildStandaloneScreenHtml } from "@/lib/export/export"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"

function slugifyFile(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "project"
}

export function ExportPanel({ project, screens }: { project: ProjectItem; screens: ScreenItem[] }) {
  const [selectedScreen, setSelectedScreen] = useState(screens[0]?.id ?? "")
  const [downloading, setDownloading] = useState(false)
  const [generatingSpec, setGeneratingSpec] = useState(false)
  const [specMarkdown, setSpecMarkdown] = useState<string | null>(null)

  async function downloadZip() {
    setDownloading(true)
    try {
      const res = await fetch(`/api/export/${project.id}?format=zip`)
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        toast.error(data.error || "Could not build the export.")
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${slugifyFile(project.name)}-export.zip`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      toast.success("Export downloaded")
    } catch {
      toast.error("Network error while exporting.")
    } finally {
      setDownloading(false)
    }
  }

  async function copyHtml() {
    const screen = screens.find((s) => s.id === selectedScreen)
    if (!screen) {
      toast.error("Choose a screen first.")
      return
    }
    const known = new Set(screens.map((s) => s.slug))
    const doc = buildStandaloneScreenHtml(
      { name: project.name, description: project.description, designSystem: project.designSystem, fidelity: project.fidelity },
      screen,
      { knownSlugs: known }
    )
    try {
      await navigator.clipboard.writeText(doc)
      toast.success("Standalone HTML copied")
    } catch {
      toast.error("Could not copy to clipboard.")
    }
  }

  async function generateSpec() {
    setGeneratingSpec(true)
    try {
      const res = await fetch(`/api/export/${project.id}?format=spec`)
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Could not generate the handoff spec.")
        return
      }
      setSpecMarkdown(data.markdown)
      toast.success("Handoff spec ready")
    } catch {
      toast.error("Network error while generating the spec.")
    } finally {
      setGeneratingSpec(false)
    }
  }

  function downloadSpec() {
    if (!specMarkdown) return
    const blob = new Blob([specMarkdown], { type: "text/markdown;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${slugifyFile(project.name)}-handoff.md`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  async function copySpec() {
    if (!specMarkdown) return
    try {
      await navigator.clipboard.writeText(specMarkdown)
      toast.success("Spec copied")
    } catch {
      toast.error("Could not copy to clipboard.")
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center gap-2">
          <RiDownload2Line className="h-4 w-4 text-primary" />
          <h2 className="font-display text-[26px] font-normal">Download HTML/CSS zip</h2>
        </div>
        <p className="mt-2 text-[13px] text-muted-foreground">
          Pure standalone <code className="font-mono text-[12px]">.html</code> files — one per artifact, with all
          CSS inline (design tokens + Mockup Kit + screen CSS) plus an{" "}
          <code className="font-mono text-[12px]">index.html</code>. Links between files become real relative links,
          so any downloaded file opens directly in a real browser with no server or build step.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button className="btn-electric" onClick={() => void downloadZip()} disabled={downloading || screens.length === 0}>
            <RiDownload2Line className="h-4 w-4" />
            {downloading ? "Building zip…" : "Download zip"}
          </Button>
          <span className="text-[12px] text-muted-foreground">
            {screens.length} HTML file{screens.length === 1 ? "" : "s"} · all output sanitised
          </span>
        </div>
        {screens.length > 0 && (
          <div className="mt-5 divide-y divide-border rounded-lg border border-border">
            {screens.map((screen) => (
              <div key={screen.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
                <div className="min-w-0">
                  <div className="truncate text-[13px] text-foreground">{screen.name}</div>
                  <div className="truncate font-mono text-[10px] text-muted-foreground">{screen.slug}.html</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button variant="outline" size="sm" asChild>
                    <a href={`/api/screens/${screen.id}/html`} target="_blank" rel="noreferrer">
                      <RiExternalLinkLine className="h-3.5 w-3.5" />
                      View
                    </a>
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <a href={`/api/screens/${screen.id}/html?download=1`} download>
                      <RiDownload2Line className="h-3.5 w-3.5" />
                      .html
                    </a>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center gap-2">
          <RiCodeSSlashLine className="h-4 w-4 text-primary" />
          <h2 className="font-display text-[26px] font-normal">Copy single-screen HTML</h2>
        </div>
        <p className="mt-2 text-[13px] text-muted-foreground">
          Copies a complete pure HTML document with design tokens, Mockup Kit and screen CSS inlined.
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <Label>HTML file</Label>
          <Select value={selectedScreen} onValueChange={setSelectedScreen} disabled={screens.length === 0}>
            <SelectTrigger className="h-10 w-full">
              <SelectValue placeholder="Choose a screen" />
            </SelectTrigger>
            <SelectContent>
              {screens.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name} · {s.slug}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button variant="outline" className="mt-4" onClick={() => void copyHtml()} disabled={!selectedScreen}>
          Copy HTML
        </Button>
      </section>

      <section className="rounded-xl border border-border bg-card p-6 lg:col-span-2">
        <div className="flex items-center gap-2">
          <RiFileTextLine className="h-4 w-4 text-primary" />
          <h2 className="font-display text-[26px] font-normal">Handoff spec</h2>
        </div>
        <p className="mt-2 max-w-3xl text-[13px] text-muted-foreground">
          A Markdown document for a coding agent: purpose, design tokens, screen-by-screen sections, flows and
          content notes. Uses the model assigned to the <strong className="font-normal text-foreground">Spec writer</strong>{" "}
          role (or falls back to the generator chain).
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button className="btn-electric" onClick={() => void generateSpec()} disabled={generatingSpec || screens.length === 0}>
            <RiSparklingLine className="h-4 w-4" />
            {generatingSpec ? "Writing spec…" : specMarkdown ? "Regenerate spec" : "Generate handoff spec"}
          </Button>
          {specMarkdown && (
            <>
              <Button variant="outline" onClick={downloadSpec}>
                <RiDownload2Line className="h-4 w-4" />
                Download .md
              </Button>
              <Button variant="ghost" onClick={() => void copySpec()}>
                Copy Markdown
              </Button>
            </>
          )}
        </div>
        {specMarkdown && (
          <pre className="mt-5 max-h-[420px] overflow-auto rounded-lg border border-border bg-background p-4 font-mono text-[12px] leading-relaxed whitespace-pre-wrap text-foreground">
            {specMarkdown}
          </pre>
        )}
      </section>
    </div>
  )
}
