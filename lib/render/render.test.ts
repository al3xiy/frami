import { describe, expect, it } from "vitest"
import { DEFAULT_DESIGN_SYSTEM } from "@/lib/design/presets"
import { sanitizeScreenCss, sanitizeScreenHtml } from "@/lib/html/sanitize"
import { hasSections } from "@/lib/html/sections"
import { buildStandaloneScreenHtml } from "@/lib/export/export"
import { renderArtifact } from "./render"
import type { ArtifactSpec } from "./spec"

const landingSpec: ArtifactSpec = {
  product: { name: "Kijani Ledger", tagline: "M-Pesa bookkeeping", logoMark: "K" },
  archetype: "landing",
  style: { background: "glow", heroLayout: "split", density: "comfortable" },
  nav: { items: [{ label: "Features", view: "landing" }, { label: "Start trial", view: "signup" }] },
  views: [
    {
      id: "landing",
      name: "Landing",
      kind: "landing",
      title: "Kijani Ledger",
      subtitle: "Reconcile M-Pesa automatically",
      blocks: [
        { type: "hero", headline: "Reconcile M-Pesa before your coffee cools.", subhead: "Books that keep themselves.", primaryCta: { label: "Start trial", view: "signup" }, visual: "dashboard", stats: [{ value: "240+", label: "shops" }] },
        { type: "features", title: "Books that keep themselves", layout: "bento", items: [{ title: "Auto match", text: "Matches lines to invoices.", icon: "check", wide: true }, { title: "Stock alerts", text: "Know before you run out.", icon: "bell" }] },
        { type: "pricing", title: "Pricing", plans: [{ name: "Duka", description: "One shop", price: "KES 0", annualPrice: "KES 0", features: ["One till"], cta: { label: "Start", view: "signup" }, featured: true }] },
        { type: "faq", title: "FAQ", items: [{ q: "Works with M-Pesa?", a: "Yes, automatically." }] }
      ]
    },
    {
      id: "signup",
      name: "Sign up",
      kind: "form",
      title: "Start your trial",
      blocks: [
        { type: "form", title: "Create workspace", fields: [{ name: "name", label: "Full name", type: "text", required: true }, { name: "email", label: "Email", type: "email", required: true }], submitLabel: "Create workspace", back: { label: "Back", view: "landing" }, successView: "landing", summary: { title: "Trial", rows: [{ label: "Plan", value: "14 days" }] } }
      ]
    }
  ]
}

const workflowSpec: ArtifactSpec = {
  product: { name: "Mara Salon", logoMark: "M" },
  archetype: "workflow",
  nav: { items: [{ label: "Home", view: "home" }, { label: "Book", view: "booking" }, { label: "Approvals", view: "approvals" }] },
  views: [
    { id: "home", name: "Home", kind: "dashboard", title: "Dashboard", blocks: [
      { type: "stats", items: [{ label: "Balance", value: "12 days", trend: "2 days", trendDir: "up" }] },
      { type: "table", title: "Requests", columns: [{ key: "name", label: "Name", type: "avatar" }, { key: "status", label: "Status", type: "badge" }], rows: [{ name: "Amina Wanjiku", status: "Pending" }, { name: "Brian Ochieng", status: "Approved" }, { name: "Faith Njeri", status: "Pending" }], statusKey: "status", actions: [{ label: "Approve", setStatus: "Approved", tone: "primary" }, { label: "Decline", setStatus: "Declined", tone: "danger" }] }
    ] },
    { id: "booking", name: "Book", kind: "form", title: "Choose your service", blocks: [
      { type: "form", title: "Booking details", fields: [{ name: "wf-name", label: "Your name", type: "text", required: true }, { name: "wf-service", label: "Service", type: "select", options: ["Silk press", "Glow facial"], required: true }, { name: "wf-date", label: "Preferred date", type: "date", required: true }], submitLabel: "Confirm booking", successView: "confirmation", summary: { title: "Summary", rows: [{ label: "Service", value: "{{field:wf-service}}" }] } }
    ] },
    { id: "confirmation", name: "Confirmation", kind: "confirmation", title: "Confirmed", blocks: [
      { type: "confirmation", badge: "Confirmed", title: "You're booked, {{field:wf-name}}", message: "We sent a confirmation SMS.", rows: [{ label: "Service", value: "{{field:wf-service}}" }], actions: [{ label: "Book another", view: "booking" }] }
    ] }
  ]
}

describe("structured artifact renderer", () => {
  it("renders a rich landing page with inline SVG visuals, blocks and working script", () => {
    const { html, css } = renderArtifact(landingSpec, DEFAULT_DESIGN_SYSTEM)
    expect(hasSections(html)).toBe(true)
    expect(html).toContain('data-view="landing"')
    expect(html).toContain('data-view="signup"')
    expect(html).toContain("<svg")
    expect(html).toContain("Reconcile M-Pesa before your coffee cools.")
    expect(html).toContain("data-goto")
    expect(html).toContain("fr-form")
    expect(html).toContain("<script>")
    expect(html).toContain("addEventListener")
    expect(css).toContain(".fr-hero")
    expect(css).toContain("@media")
    expect(css).toContain("prefers-reduced-motion")
    expect(css).not.toContain("@import")
  })

  it("renders a multi-view workflow with shell, seeded rows, forms, pricing toggle and confirmation bindings", () => {
    const { html, css } = renderArtifact(workflowSpec, DEFAULT_DESIGN_SYSTEM)
    expect(html).toContain("fr-sidebar")
    expect(html).toContain("Amina Wanjiku")
    expect(html).toContain("Brian Ochieng")
    expect(html).toContain("data-row")
    expect(html).toContain("data-row-action")
    expect(html).toContain("data-bind=\"field:wf-name\"")
    expect(html).toMatch(/hidden[^>]*data-view="confirmation"/)
    expect(html).toContain("Mara Salon")
    expect(css).toContain(".fr-app")
    expect(css).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u)
  })

  it("survives HTML/CSS sanitisation with its inline script intact and exports as a standalone HTML file", () => {
    const { html, css } = renderArtifact(workflowSpec, DEFAULT_DESIGN_SYSTEM)
    const cleanHtml = sanitizeScreenHtml(html)
    const cleanCss = sanitizeScreenCss(css)
    expect(hasSections(cleanHtml)).toBe(true)
    expect(cleanHtml).toContain("<script>")
    expect(cleanHtml).toContain("addEventListener")
    expect(cleanHtml).toContain("data-view=\"booking\"")
    expect(cleanCss).toContain(".fr-app")
    const standalone = buildStandaloneScreenHtml(
      { name: "Mara", description: null, designSystem: DEFAULT_DESIGN_SYSTEM, fidelity: "hifi" },
      { id: "1", name: "Mara", slug: "mara", html: cleanHtml, css: cleanCss, device: "desktop" }
    )
    expect(standalone.startsWith("<!doctype html>")).toBe(true)
    expect(standalone).toContain("<script>")
    expect(standalone).toContain("data-view=\"booking\"")
  })
})
