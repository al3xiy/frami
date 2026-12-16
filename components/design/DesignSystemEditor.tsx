"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { RiPaintLine, RiSaveLine } from "@remixicon/react"
import type { DesignSystem } from "@/lib/design/schema"
import { PRESETS, designSystemToCss } from "@/lib/design/presets"
import { PreviewFrame } from "@/components/preview/preview-frame"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import type { ScreenItem } from "@/components/project/types"
import { KIT_CSS } from "@/lib/preview/kit.css"

const COLOR_FIELDS: { key: keyof DesignSystem["colors"]; label: string }[] = [
  { key: "bg", label: "Background" },
  { key: "surface", label: "Surface" },
  { key: "text", label: "Text" },
  { key: "muted", label: "Muted text" },
  { key: "border", label: "Border" },
  { key: "primary", label: "Primary" },
  { key: "accent", label: "Accent" },
]

const DEMO_HTML = `<div>
  <header class="mk-nav mk-container">
    <span class="mk-brand"><span class="mk-brand-mark">K</span>Kijani</span>
    <div class="mk-nav-links"><a>Product</a><a>Pricing</a><a>Customers</a></div>
    <a class="mk-btn mk-btn-primary mk-btn-sm">Start free</a>
  </header>
  <section data-section="demo" class="mk-section-sm">
    <div class="mk-container mk-split">
      <div class="mk-stack">
        <span class="mk-eyebrow">Design preview</span>
        <h1 style="font-size: clamp(2rem, 4vw, 3.2rem)">See every token change instantly.</h1>
        <p class="mk-lede">Headings use the heading font and body copy uses the body font. Buttons, cards and surfaces all read from the same palette.</p>
        <div class="mk-row"><a class="mk-btn mk-btn-primary">Primary action</a><a class="mk-btn">Secondary</a></div>
      </div>
      <div class="mk-card">
        <div class="mk-card-icon">01</div>
        <h3>Reconcile M-Pesa</h3>
        <p>Match payments to invoices automatically and close the month sooner.</p>
        <div class="mk-row" style="margin-top: 16px"><span class="mk-badge mk-badge-primary">Live</span><span class="mk-badge">Finance</span></div>
      </div>
    </div>
  </section>
</div>`

export function DesignSystemEditor({
  projectId,
  designSystem,
  fidelity,
  previewScreen,
}: {
  projectId: string
  designSystem: DesignSystem
  fidelity: string
  previewScreen: ScreenItem | null
}) {
  const router = useRouter()
  const [ds, setDs] = useState<DesignSystem>(designSystem)
  const [fidelityValue, setFidelityValue] = useState(fidelity)
  const [saving, setSaving] = useState(false)
  const [activePreset, setActivePreset] = useState<string | null>(designSystem.preset ?? null)

  function patchColor(key: keyof DesignSystem["colors"], value: string) {
    setDs((prev) => ({ ...prev, preset: "custom", colors: { ...prev.colors, [key]: value } }))
    setActivePreset("custom")
  }

  function applyPreset(presetId: string) {
    const preset = PRESETS.find((p) => p.id === presetId)
    if (!preset) return
    setDs(preset.designSystem)
    setActivePreset(preset.id)
  }

  async function save() {
    setSaving(true)
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ designSystem: ds, fidelity: fidelityValue }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Could not save the design system.")
        return
      }
      toast.success("Design system saved")
      router.refresh()
    } catch {
      toast.error("Network error.")
    } finally {
      setSaving(false)
    }
  }

  const demoHtml = previewScreen?.html || DEMO_HTML
  const demoCss = previewScreen?.css || ""

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="space-y-8">
        <section>
          <div className="flex items-center gap-2">
            <RiPaintLine className="h-4 w-4 text-muted-foreground" />
            <h2 className="font-display text-[28px] font-normal">Presets</h2>
          </div>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Start from a curated pairing, then fine-tune below. Tokens restyle every screen instantly.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={cn(
                  "rounded-xl border p-4 text-left transition-colors",
                  activePreset === preset.id
                    ? "border-primary bg-primary/[0.04]"
                    : "border-border bg-card hover:border-primary/40"
                )}
              >
                <div className="flex items-center gap-1.5">
                  {[preset.designSystem.colors.bg, preset.designSystem.colors.surface, preset.designSystem.colors.primary, preset.designSystem.colors.text, preset.designSystem.colors.accent].map(
                    (c, i) => (
                      <span
                        key={i}
                        className="h-4 w-4 rounded-full border border-black/10"
                        style={{ background: c }}
                      />
                    )
                  )}
                </div>
                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <span className="font-display text-[20px] leading-tight">{preset.name}</span>
                  <span
                    className="font-display text-[22px] leading-none"
                    style={{ fontFamily: preset.designSystem.fonts.heading }}
                  >
                    Aa
                  </span>
                </div>
                <p className="mt-1 text-[12px] text-muted-foreground">{preset.description}</p>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  {preset.designSystem.fonts.heading} · {preset.designSystem.fonts.body}
                </p>
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-5">
          <h3 className="font-display text-[22px] font-normal">Colours</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {COLOR_FIELDS.map((field) => (
              <div key={field.key} className="flex items-center gap-3">
                <input
                  type="color"
                  aria-label={field.label}
                  value={ds.colors[field.key]}
                  onChange={(e) => patchColor(field.key, e.target.value)}
                  className="h-9 w-11 cursor-pointer rounded-md border border-border bg-transparent p-0.5"
                />
                <div className="min-w-0 flex-1">
                  <Label className="text-[12px] text-muted-foreground">{field.label}</Label>
                  <Input
                    value={ds.colors[field.key]}
                    onChange={(e) => {
                      const v = e.target.value
                      setDs((prev) => ({
                        ...prev,
                        preset: "custom",
                        colors: { ...prev.colors, [field.key]: v },
                      }))
                      if (/^#[0-9a-fA-F]{6}$/.test(v)) setActivePreset("custom")
                    }}
                    className="h-8 font-mono text-[12px]"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-5">
          <h3 className="font-display text-[22px] font-normal">Typography &amp; feel</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="font-heading">Heading font (Google Fonts)</Label>
              <Input
                id="font-heading"
                value={ds.fonts.heading}
                onChange={(e) =>
                  setDs((prev) => ({ ...prev, preset: "custom", fonts: { ...prev.fonts, heading: e.target.value } }))
                }
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="font-body">Body font (Google Fonts)</Label>
              <Input
                id="font-body"
                value={ds.fonts.body}
                onChange={(e) =>
                  setDs((prev) => ({ ...prev, preset: "custom", fonts: { ...prev.fonts, body: e.target.value } }))
                }
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="radius">Corner radius ({ds.radius}px)</Label>
              <input
                id="radius"
                type="range"
                min={0}
                max={24}
                step={1}
                value={ds.radius}
                onChange={(e) => setDs((prev) => ({ ...prev, preset: "custom", radius: Number(e.target.value) }))}
                className="accent-[var(--primary)]"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="density">Density</Label>
              <select
                id="density"
                className="input-field h-10 text-[13px]"
                value={ds.density}
                onChange={(e) =>
                  setDs((prev) => ({
                    ...prev,
                    preset: "custom",
                    density: e.target.value as DesignSystem["density"],
                  }))
                }
              >
                <option value="compact">Compact</option>
                <option value="comfortable">Comfortable</option>
                <option value="airy">Airy</option>
              </select>
            </div>
            <div className="flex flex-col gap-2 sm:col-span-2">
              <Label htmlFor="tone">Tone</Label>
              <Textarea
                id="tone"
                rows={2}
                value={ds.tone}
                onChange={(e) => setDs((prev) => ({ ...prev, preset: "custom", tone: e.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-2 sm:col-span-2">
              <Label htmlFor="project-fidelity">Default fidelity</Label>
              <select
                id="project-fidelity"
                className="input-field h-10 text-[13px]"
                value={fidelityValue}
                onChange={(e) => setFidelityValue(e.target.value)}
              >
                <option value="hifi">Hi-fi</option>
                <option value="wireframe">Wireframe</option>
              </select>
            </div>
          </div>
          <div className="mt-5 flex items-center gap-3">
            <Button className="btn-electric" onClick={() => void save()} disabled={saving}>
              <RiSaveLine className="h-4 w-4" />
              {saving ? "Saving…" : "Save design system"}
            </Button>
            <span className="text-[12px] text-muted-foreground">Applies to previews, exports and new generations.</span>
          </div>
        </section>
      </div>

      <div className="xl:sticky xl:top-20 xl:self-start">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-[22px] font-normal">Live preview</h3>
          <span className="label-caps">Updates as you edit</span>
        </div>
        <div className="h-[560px] overflow-hidden rounded-xl border border-border bg-muted">
          <PreviewFrame
            designSystem={ds}
            html={demoHtml}
            css={demoCss}
            fidelity={fidelityValue}
            deviceWidth={1440}
            zoom={0.55}
          />
        </div>
        <details className="mt-3 rounded-lg border border-border bg-card p-3 text-[12px]">
          <summary className="cursor-pointer text-muted-foreground">View generated CSS tokens</summary>
          <pre className="mt-2 max-h-48 overflow-auto font-mono text-[11px] whitespace-pre-wrap text-muted-foreground">
            {designSystemToCss(ds)}
          </pre>
        </details>
        <p className="mt-2 text-[11px] text-muted-foreground">
          Kit styles: {Math.round(KIT_CSS.length / 1024)} KB shared across previews and exports.
        </p>
      </div>
    </div>
  )
}
