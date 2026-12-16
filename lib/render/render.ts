import type { DesignSystem } from "@/lib/design/schema"
import type { ArtifactSpec, SpecBlock, SpecView } from "./spec"

/* ───────────────────────── helpers ───────────────────────── */

function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function str(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : typeof v === "number" ? String(v) : fallback
}
function num(v: unknown, fallback = 0): number {
  const n = typeof v === "number" ? v : Number(v)
  return Number.isFinite(n) ? n : fallback
}
function arr<T = unknown>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : []
}
function obj(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" ? (v as Record<string, unknown>) : {}
}
function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}
function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("")
}

/** Replace {{field:name}} / {{choice}} tokens with bindable spans. */
function bind(strValue: unknown): string {
  const raw = String(strValue ?? "")
  let out = ""
  let last = 0
  const re = /\{\{\s*(field:[\w.-]+|choice)\s*\}\}/g
  let m: RegExpExecArray | null
  while ((m = re.exec(raw))) {
    out += esc(raw.slice(last, m.index))
    const token = m[1]
    out += `<span data-bind="${esc(token)}">—</span>`
    last = m.index + m[0].length
  }
  out += esc(raw.slice(last))
  return out
}

/* ───────────────────────── SVG icons ───────────────────────── */

const ICONS: Record<string, string> = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-6h6v6"/>',
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06-2.83 2.83-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21h-4v-.09a1.7 1.7 0 0 0-1-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3v-4h.05A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.55V3h4v.05a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9a1.7 1.7 0 0 0 1.55 1H21v4h-.05a1.7 1.7 0 0 0-1.55 1z"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  sparkle: '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>',
  chart: '<path d="M3 3v18h18"/><path d="m7 15 4-5 3 3 5-7"/>',
  wallet: '<path d="M20 12V8a2 2 0 0 0-2-2H5a2 2 0 0 1 0-4h13v4"/><path d="M3 6v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/><path d="M16 12h5v4h-5a2 2 0 0 1 0-4z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.9.4 1.9.6 2.9.7a2 2 0 0 1 1.7 2z"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M2 13h20"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
  star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 12 10 5 10-5M2 17l10 5 10-5"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  credit: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
}

function icon(name: unknown, cls = "fr-ico"): string {
  const key = String(name || "sparkle").toLowerCase()
  const paths = ICONS[key] || ICONS.sparkle
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">${paths}</svg>`
}

/* ───────────────────────── visual compositions ───────────────────────── */

function miniChart(width = 260, height = 84, values = [22, 38, 30, 52, 44, 68, 58, 82], stroke = "var(--primary)"): string {
  const max = Math.max(...values, 1)
  const step = width / Math.max(values.length - 1, 1)
  const pts = values.map((v, i) => `${Math.round(i * step)},${Math.round(height - (v / max) * (height - 10) - 4)}`)
  const line = pts.join(" ")
  const area = `0,${height} ${line} ${width},${height}`
  return `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="fr-chart-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${stroke}" stop-opacity="0.25"/><stop offset="1" stop-color="${stroke}" stop-opacity="0"/></linearGradient></defs>
    <polygon points="${area}" fill="url(#fr-chart-fill)"></polygon>
    <polyline points="${line}" fill="none" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></polyline>
  </svg>`
}

function renderVisual(kind: unknown): string {
  const type = String(kind || "dashboard")
  if (type === "phone") {
    return `<div class="fr-visual fr-visual-phone" aria-hidden="true">
      <div class="fr-phone">
        <div class="fr-phone-bar"></div>
        <div class="fr-phone-card fr-phone-hero"><span class="fr-skel w60"></span><span class="fr-skel w40"></span><span class="fr-pill-skel"></span></div>
        <div class="fr-phone-row"><span class="fr-avatar-skel"></span><div><span class="fr-skel w50"></span><span class="fr-skel w30"></span></div><span class="fr-tick">${icon("check")}</span></div>
        <div class="fr-phone-row"><span class="fr-avatar-skel alt"></span><div><span class="fr-skel w55"></span><span class="fr-skel w35"></span></div><span class="fr-tick">${icon("check")}</span></div>
        <div class="fr-phone-row"><span class="fr-avatar-skel alt2"></span><div><span class="fr-skel w45"></span><span class="fr-skel w25"></span></div><span class="fr-tick">${icon("check")}</span></div>
        <div class="fr-phone-cta"></div>
      </div>
      <div class="fr-float-card fr-float-a"><span class="fr-float-ico">${icon("sparkle")}</span><div><strong>Confirmed</strong><span>in under 2 minutes</span></div></div>
      <div class="fr-float-card fr-float-b"><strong>4.9★</strong><span>from 1,200+ customers</span></div>
    </div>`
  }
  if (type === "cards") {
    return `<div class="fr-visual fr-visual-cards" aria-hidden="true">
      <div class="fr-stack-card back2"></div>
      <div class="fr-stack-card back1"></div>
      <div class="fr-stack-card main">
        <div class="fr-panel-head"><strong>Activity</strong><span class="fr-badge">Live</span></div>
        <div class="fr-stack-row"><span class="fr-avatar-skel"></span><div><span class="fr-skel w60"></span><span class="fr-skel w35"></span></div><span class="fr-badge fr-badge-ok">Done</span></div>
        <div class="fr-stack-row"><span class="fr-avatar-skel alt"></span><div><span class="fr-skel w50"></span><span class="fr-skel w40"></span></div><span class="fr-badge">Review</span></div>
        <div class="fr-stack-row"><span class="fr-avatar-skel alt2"></span><div><span class="fr-skel w55"></span><span class="fr-skel w30"></span></div><span class="fr-badge fr-badge-ok">Done</span></div>
        <div class="fr-stack-footer"><span class="fr-skel w30"></span><span class="fr-mini-btn"></span></div>
      </div>
    </div>`
  }
  if (type === "chart") {
    return `<div class="fr-visual fr-visual-chart" aria-hidden="true">
      <div class="fr-chart-card">
        <div class="fr-panel-head"><div><span class="fr-skel w35"></span><strong class="fr-big-num">KES 482k</strong></div><span class="fr-badge fr-badge-ok">+12.4%</span></div>
        ${miniChart(320, 120, [26, 42, 34, 58, 46, 72, 64, 88, 74, 92])}
        <div class="fr-chart-days"><span>Mon</span><span>Wed</span><span>Fri</span><span>Sun</span></div>
      </div>
      <div class="fr-float-card fr-float-a"><span class="fr-float-ico">${icon("chart")}</span><div><strong>98.2%</strong><span>settled instantly</span></div></div>
    </div>`
  }
  if (type === "abstract") {
    return `<div class="fr-visual fr-visual-abstract" aria-hidden="true">
      <div class="fr-orb orb-1"></div><div class="fr-orb orb-2"></div>
      <div class="fr-glass-card"><span class="fr-kicker">Your workspace</span><strong>One calm place for every moving part.</strong><div class="fr-glass-bars"><i></i><i></i><i></i></div></div>
      <div class="fr-float-card fr-float-b"><span class="fr-float-ico">${icon("check")}</span><div><strong>Ready today</strong><span>no setup needed</span></div></div>
    </div>`
  }
  return `<div class="fr-visual fr-visual-dashboard" aria-hidden="true">
    <div class="fr-browser">
      <div class="fr-browser-bar"><i></i><i></i><i></i><span class="fr-url-pill"></span></div>
      <div class="fr-dash">
        <div class="fr-dash-side"><span class="fr-dot-brand"></span><span class="fr-skel w70"></span><span class="fr-skel w55"></span><span class="fr-skel w60"></span><span class="fr-skel w40"></span></div>
        <div class="fr-dash-main">
          <div class="fr-dash-head"><span class="fr-skel w30"></span><span class="fr-mini-btn"></span></div>
          <div class="fr-dash-kpis">
            <div class="fr-dash-kpi"><span class="fr-skel w40"></span><strong>KES 482k</strong><span class="fr-badge fr-badge-ok">+12%</span></div>
            <div class="fr-dash-kpi"><span class="fr-skel w45"></span><strong>1,284</strong><span class="fr-badge fr-badge-ok">98%</span></div>
            <div class="fr-dash-kpi"><span class="fr-skel w35"></span><strong>37</strong><span class="fr-badge">Pending</span></div>
          </div>
          <div class="fr-dash-chart">${miniChart(360, 100, [32, 46, 38, 58, 52, 72, 62, 84, 78, 94])}</div>
          <div class="fr-dash-rows"><span class="fr-skel w80"></span><span class="fr-skel w65"></span><span class="fr-skel w70"></span></div>
        </div>
      </div>
    </div>
    <div class="fr-float-card fr-float-a"><span class="fr-float-ico">${icon("sparkle")}</span><div><strong>Reconciled</strong><span>every payment matched</span></div></div>
    <div class="fr-float-card fr-float-b"><span class="fr-float-ico">${icon("clock")}</span><div><strong>4.2s</strong><span>avg. settlement</span></div></div>
  </div>`
}

/* ───────────────────────── UI primitives ───────────────────────── */

function button(args: { label: string; view?: string; action?: string; variant?: string; iconName?: string }): string {
  const view = args.view ? ` data-goto="${esc(args.view)}"` : ""
  const action = args.action ? ` data-action="${esc(args.action)}"` : ""
  const cls = args.variant === "ghost" ? "fr-btn fr-btn-ghost" : args.variant === "soft" ? "fr-btn fr-btn-soft" : "fr-btn fr-btn-primary"
  return `<button type="button" class="${cls}"${view}${action}>${esc(args.label)}${args.iconName ? icon(args.iconName, "fr-ico fr-ico-sm") : ""}</button>`
}

function ctaButton(cta: unknown, opts: { variant?: string; iconName?: string } = {}): string {
  const c = obj(cta)
  const label = str(c.label)
  if (!label) return ""
  return button({ label, view: str(c.view) || undefined, action: str(c.action) || undefined, ...opts })
}

function sectionHead(block: SpecBlock): string {
  const title = str(block.title)
  const subtitle = str(block.subtitle)
  if (!title && !subtitle) return ""
  return `<div class="fr-sec-head">
    ${title ? `<h2>${esc(title)}</h2>` : ""}
    ${subtitle ? `<p>${esc(subtitle)}</p>` : ""}
  </div>`
}

function statusTone(status: string): string {
  const s = status.toLowerCase()
  if (/approv|paid|complete|success|active|resolved|today|done|confirmed|available/.test(s)) return "ok"
  if (/pending|await|review|progress|wait|scheduled|open/.test(s)) return "warn"
  if (/declin|reject|fail|overdue|cancel|urgent|blocked/.test(s)) return "bad"
  return "neutral"
}

/* ───────────────────────── block renderers ───────────────────────── */

function renderHero(block: SpecBlock): string {
  const stats = arr<Record<string, unknown>>(block.stats)
  const primary = ctaButton(block.primaryCta, { iconName: "arrow" })
  const secondary = ctaButton(block.secondaryCta, { variant: "ghost" })
  const proof = str(block.proof)
  return `<section class="fr-hero fr-reveal" data-hero="true">
    <div class="fr-hero-copy">
      ${str(block.eyebrow) ? `<span class="fr-kicker">${esc(block.eyebrow)}</span>` : ""}
      <h1>${bind(block.headline || "A clearer way to work")}</h1>
      ${block.subhead ? `<p class="fr-lede">${bind(block.subhead)}</p>` : ""}
      <div class="fr-hero-actions">${primary}${secondary}</div>
      ${proof ? `<p class="fr-proof">${esc(proof)}</p>` : ""}
      ${stats.length > 0 ? `<div class="fr-hero-stats">${stats.map((s) => `<div><strong>${esc(s.value)}</strong><span>${esc(s.label)}</span></div>`).join("")}</div>` : ""}
      ${str(block.note) ? `<p class="fr-note">${esc(block.note)}</p>` : ""}
    </div>
    <div class="fr-hero-visual">${renderVisual(block.visual || "dashboard")}</div>
  </section>`
}

function renderStats(block: SpecBlock): string {
  const items = arr<Record<string, unknown>>(block.items)
  return `<section class="fr-section fr-section-tight fr-reveal">
    ${sectionHead(block)}
    <div class="fr-stats-grid">${items
      .map((item) => {
        const trend = str(item.trend)
        const dir = str(item.trendDir) === "down" ? "down" : "up"
        return `<div class="fr-stat-card">
          <span class="fr-stat-label">${esc(item.label)}</span>
          <strong class="fr-stat-value">${esc(item.value)}</strong>
          ${trend ? `<span class="fr-stat-trend is-${dir}">${dir === "up" ? "▲" : "▼"} ${esc(trend)}</span>` : ""}
        </div>`
      })
      .join("")}</div>
  </section>`
}

function renderFeatures(block: SpecBlock): string {
  const items = arr<Record<string, unknown>>(block.items)
  const bento = str(block.layout) === "bento" || items.length >= 4
  return `<section class="fr-section fr-reveal">
    ${sectionHead(block)}
    <div class="${bento ? "fr-bento" : "fr-feature-grid"}">
      ${items
        .map((item, i) => {
          const wide = item.wide === true || (bento && i === 0)
          return `<article class="fr-feature-card ${wide ? "is-wide" : ""} ${bento ? `fr-span-${wide ? "8" : "4"}` : ""}">
            <div class="fr-feature-top"><span class="fr-icon-badge">${icon(item.icon)}</span>${item.tag ? `<span class="fr-chip-static">${esc(item.tag)}</span>` : ""}</div>
            <h3>${esc(item.title)}</h3>
            <p>${esc(item.text)}</p>
            ${wide ? `<div class="fr-feature-art">${renderVisual(i % 2 === 0 ? "chart" : "cards")}</div>` : ""}
          </article>`
        })
        .join("")}
    </div>
  </section>`
}

function renderSplit(block: SpecBlock): string {
  const bullets = arr(block.bullets)
  const reverse = block.reverse === true
  return `<section class="fr-section fr-reveal">
    <div class="fr-split ${reverse ? "is-reverse" : ""}">
      <div class="fr-split-copy">
        ${str(block.title) ? `<h2>${esc(block.title)}</h2>` : ""}
        ${str(block.text) ? `<p class="fr-lede">${esc(block.text)}</p>` : ""}
        ${bullets.length > 0 ? `<ul class="fr-checks">${bullets.map((b) => `<li>${icon("check", "fr-ico fr-ico-sm")}<span>${esc(b)}</span></li>`).join("")}</ul>` : ""}
        ${block.cta ? `<div class="fr-hero-actions">${ctaButton(block.cta, { variant: "soft" })}</div>` : ""}
      </div>
      <div class="fr-split-visual">${renderVisual(block.visual || "cards")}</div>
    </div>
  </section>`
}

function renderSteps(block: SpecBlock): string {
  const items = arr<Record<string, unknown>>(block.items)
  return `<section class="fr-section fr-reveal">
    ${sectionHead(block)}
    <ol class="fr-steps">${items
      .map(
        (item, i) => `<li class="fr-step-card"><span class="fr-step-num">${i + 1}</span><div><h3>${esc(item.title)}</h3><p>${esc(item.text)}</p></div></li>`
      )
      .join("")}</ol>
  </section>`
}

function renderTestimonials(block: SpecBlock): string {
  const items = arr<Record<string, unknown>>(block.items)
  return `<section class="fr-section fr-reveal">
    ${sectionHead(block)}
    <div class="fr-testimonial-grid">${items
      .map(
        (item) => `<figure class="fr-testimonial-card">
          <blockquote>“${esc(item.quote)}”</blockquote>
          <figcaption><span class="fr-avatar">${esc(initials(str(item.name)))}</span><div><strong>${esc(item.name)}</strong><span>${esc(item.role)}</span></div></figcaption>
        </figure>`
      )
      .join("")}</div>
  </section>`
}

function renderPricing(block: SpecBlock): string {
  const plans = arr<Record<string, unknown>>(block.plans)
  const hasAnnual = plans.some((p) => str(p.annualPrice))
  return `<section class="fr-section fr-reveal">
    ${sectionHead(block)}
    ${hasAnnual ? `<div class="fr-center"><div class="fr-segmented" role="group" aria-label="Billing period"><button type="button" class="fr-segment is-active" data-billing="monthly">Monthly</button><button type="button" class="fr-segment" data-billing="annual">Annual <span class="fr-save">save 20%</span></button></div></div>` : ""}
    <div class="fr-pricing-grid">${plans
      .map((plan) => {
        const features = arr(plan.features)
        return `<article class="fr-price-card ${plan.featured ? "is-featured" : ""}">
          ${plan.featured ? `<span class="fr-badge fr-badge-accent">Most popular</span>` : ""}
          <h3>${esc(plan.name)}</h3>
          <p class="fr-price-desc">${esc(plan.description)}</p>
          <div class="fr-price"><span data-monthly="${esc(plan.price)}" data-annual="${esc(plan.annualPrice || plan.price)}">${esc(plan.price)}</span><small>${esc(plan.period || "/month")}</small></div>
          <ul class="fr-checks">${features.map((f) => `<li>${icon("check", "fr-ico fr-ico-sm")}<span>${esc(f)}</span></li>`).join("")}</ul>
          <div class="fr-price-cta">${ctaButton(plan.cta, { variant: plan.featured ? undefined : "soft" })}</div>
        </article>`
      })
      .join("")}</div>
  </section>`
}

function renderFaq(block: SpecBlock): string {
  const items = arr<Record<string, unknown>>(block.items)
  return `<section class="fr-section fr-section-tight fr-reveal">
    ${sectionHead(block)}
    <div class="fr-faq">${items
      .map(
        (item, i) => `<div class="fr-faq-item">
          <button type="button" class="fr-faq-q" data-faq aria-expanded="false" data-faq-target="faq-${i}"><span>${esc(item.q)}</span>${icon("plus", "fr-ico fr-ico-sm")}</button>
          <div class="fr-faq-a" id="faq-${i}" hidden><p>${esc(item.a)}</p></div>
        </div>`
      )
      .join("")}</div>
  </section>`
}

function renderCta(block: SpecBlock): string {
  return `<section class="fr-section fr-reveal">
    <div class="fr-cta-band">
      <div>
        <h2>${esc(block.title)}</h2>
        ${block.text ? `<p>${esc(block.text)}</p>` : ""}
      </div>
      <div>${ctaButton(block.button, { iconName: "arrow" })}</div>
    </div>
  </section>`
}

function renderNotice(block: SpecBlock): string {
  const tone = str(block.tone, "info")
  return `<div class="fr-notice fr-notice-${esc(tone)}">${icon(tone === "success" ? "check" : tone === "warning" ? "shield" : "sparkle")}<div>${block.title ? `<strong>${esc(block.title)}</strong>` : ""}${block.text ? `<p>${esc(block.text)}</p>` : ""}</div></div>`
}

function renderChartSvg(valuesIn: unknown, kind: unknown): string {
  const values = arr<number>(valuesIn).map((v) => num(v, 0))
  const vals = values.length >= 2 ? values : [24, 38, 32, 54, 46, 68, 62, 84]
  const kindStr = String(kind || "area")
  const max = Math.max(...vals, 1)
  const W = 620
  const H = 220
  const pad = 18
  if (kindStr === "donut") {
    const total = vals.reduce((a, b) => a + b, 0) || 1
    let offset = 25
    const colors = ["var(--primary)", "color-mix(in srgb, var(--primary) 55%, var(--text))", "color-mix(in srgb, var(--primary) 30%, var(--border))", "var(--accent)"]
    const segs = vals.map((v, i) => {
      const pct = (v / total) * 100
      const circle = `<circle cx="110" cy="110" r="76" fill="none" stroke="${colors[i % colors.length]}" stroke-width="28" stroke-dasharray="${pct} ${100 - pct}" stroke-dashoffset="${offset}" pathLength="100"></circle>`
      offset -= pct
      return circle
    })
    return `<svg viewBox="0 0 220 220" class="fr-donut" aria-hidden="true">${segs.join("")}<circle cx="110" cy="110" r="54" fill="var(--surface)"></circle></svg>`
  }
  const step = (W - pad * 2) / Math.max(vals.length - 1, 1)
  if (kindStr === "bar") {
    const bw = Math.max(10, (W - pad * 2) / vals.length - 10)
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${vals
      .map((v, i) => {
        const h = Math.max(6, (v / max) * (H - 30))
        const x = pad + i * ((W - pad * 2) / vals.length) + 5
        return `<rect x="${x}" y="${H - h}" width="${bw}" height="${h}" rx="3" fill="var(--primary)" opacity="${i === vals.length - 1 ? "1" : "0.28"}"></rect>`
      })
      .join("")}</svg>`
  }
  const pts = vals.map((v, i) => `${Math.round(pad + i * step)},${Math.round(H - 16 - (v / max) * (H - 40))}`)
  const line = pts.join(" ")
  const area = `${pad},${H - 8} ${line} ${W - pad},${H - 8}`
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="fr-chart-svg" aria-hidden="true">
    <defs><linearGradient id="fr-area-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--primary)" stop-opacity="0.26"/><stop offset="1" stop-color="var(--primary)" stop-opacity="0"/></linearGradient></defs>
    ${[0.25, 0.5, 0.75].map((g) => `<line x1="${pad}" x2="${W - pad}" y1="${Math.round(H * g)}" y2="${Math.round(H * g)}" stroke="var(--border)" stroke-width="1" stroke-dasharray="3 5"></line>`).join("")}
    <polygon points="${area}" fill="url(#fr-area-fill)"></polygon>
    <polyline points="${line}" fill="none" stroke="var(--primary)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"></polyline>
    ${pts.map((p) => { const [x, y] = p.split(","); return `<circle cx="${x}" cy="${y}" r="4" fill="var(--surface)" stroke="var(--primary)" stroke-width="2.4"></circle>` }).join("")}
  </svg>`
}

function renderChart(block: SpecBlock): string {
  const labels = arr(block.labels)
  return `<section class="fr-section fr-section-tight fr-reveal">
    <div class="fr-chart-panel">
      <div class="fr-panel-head">
        <div><h3>${esc(block.title || "Performance")}</h3>${block.subtitle ? `<p class="fr-panel-sub">${esc(block.subtitle)}</p>` : ""}</div>
        ${block.unit ? `<span class="fr-badge">${esc(block.unit)}</span>` : ""}
      </div>
      <div class="fr-chart-wrap">${renderChartSvg(block.values, block.kind)}</div>
      ${labels.length > 0 ? `<div class="fr-chart-labels">${labels.map((l) => `<span>${esc(l)}</span>`).join("")}</div>` : ""}
      ${block.legend ? `<p class="fr-panel-sub">${esc(block.legend)}</p>` : ""}
    </div>
  </section>`
}

function renderActivity(block: SpecBlock): string {
  const items = arr<Record<string, unknown>>(block.items)
  return `<section class="fr-section fr-section-tight fr-reveal">
    <div class="fr-activity-panel">
      <div class="fr-panel-head"><h3>${esc(block.title || "Recent activity")}</h3></div>
      <ul class="fr-activity-list">${items
        .map(
          (item) => `<li><span class="fr-activity-dot is-${esc(str(item.tone, "neutral"))}"></span><div class="fr-activity-main"><strong>${esc(item.title)}</strong><span>${esc(item.meta)}</span></div><time>${esc(item.time)}</time></li>`
        )
        .join("")}</ul>
    </div>
  </section>`
}

function renderOptions(block: SpecBlock, view: SpecView): string {
  const items = arr<Record<string, unknown>>(block.items)
  const continueView = str(block.continueView)
  return `<section class="fr-section fr-section-tight fr-reveal">
    ${sectionHead(block)}
    <div class="fr-options-grid" data-options>
      ${items
        .map(
          (item, i) => `<button type="button" class="fr-option-card" data-option data-value="${esc(item.title)}" aria-pressed="${i === 0 ? "true" : "false"}">
            ${item.tag ? `<span class="fr-chip-static">${esc(item.tag)}</span>` : ""}
            <span class="fr-option-check">${icon("check", "fr-ico fr-ico-sm")}</span>
            <strong>${esc(item.title)}</strong>
            ${item.text ? `<span class="fr-option-text">${esc(item.text)}</span>` : ""}
            <span class="fr-option-foot">${item.price ? `<b>${esc(item.price)}</b>` : ""}${item.meta ? `<small>${esc(item.meta)}</small>` : ""}</span>
          </button>`
        )
        .join("")}
    </div>
    ${continueView ? `<div class="fr-form-actions"><button type="button" class="fr-btn fr-btn-primary" data-continue data-continue-view="${esc(continueView)}" data-view-id="${esc(view.id)}">${esc(block.continueLabel || "Continue")}${icon("arrow", "fr-ico fr-ico-sm")}</button></div>` : ""}
  </section>`
}

function renderForm(block: SpecBlock, view: SpecView): string {
  const fields = arr<Record<string, unknown>>(block.fields)
  const summary = obj(block.summary)
  const summaryRows = arr<Record<string, unknown>>(summary.rows)
  const computed = str(summary.computed, "none")
  const successView = str(block.successView)
  const back = obj(block.back)
  const formId = `form-${view.id}`
  const inputHtml = fields
    .map((field, fieldIndex) => {
      const name = str(field.name) || `field-${fieldIndex + 1}`
      const id = `fld-${view.id}-${name}`
      const type = str(field.type, "text")
      const required = field.required === true
      const full = field.full === true || type === "textarea"
      const label = `<label for="${esc(id)}">${esc(field.label || name)}${required ? ` <span class="fr-req">*</span>` : ""}</label>`
      let control = ""
      if (type === "textarea") {
        control = `<textarea id="${esc(id)}" name="${esc(name)}" class="fr-input" rows="4" placeholder="${esc(field.placeholder || "")}" ${required ? "required" : ""}>${esc(field.defaultValue || "")}</textarea>`
      } else if (type === "select") {
        const options = arr(field.options)
        control = `<select id="${esc(id)}" name="${esc(name)}" class="fr-input" ${required ? "required" : ""}><option value="__none__">Select…</option>${options.map((o) => `<option value="${esc(o)}" ${str(field.defaultValue) === String(o) ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`
      } else if (type === "radio") {
        const options = arr(field.options)
        const opts = options.length > 0 ? options : ["Option one", "Option two"]
        control = `<div class="fr-radio-row" role="radiogroup" aria-label="${esc(field.label || name)}">${opts
          .map((o, i) => `<label class="fr-radio-pill"><input type="radio" name="${esc(name)}" value="${esc(o)}" ${i === 0 ? "checked" : ""} ${required ? "required" : ""} /><span>${esc(o)}</span></label>`)
          .join("")}</div>`
      } else {
        control = `<input id="${esc(id)}" name="${esc(name)}" type="${esc(type)}" class="fr-input" placeholder="${esc(field.placeholder || "")}" value="${esc(field.defaultValue || "")}" ${required ? "required" : ""} />`
      }
      return `<div class="fr-field ${full ? "is-full" : ""}">
        ${label}
        ${control}
        ${field.hint ? `<p class="fr-hint">${esc(field.hint)}</p>` : ""}
        <p class="fr-error" data-error-for="${esc(name)}" hidden></p>
      </div>`
    })
    .join("")
  const summaryHtml =
    summaryRows.length > 0 || computed !== "none"
      ? `<aside class="fr-summary-card">
          <div class="fr-panel-head"><h3>${esc(summary.title || "Summary")}</h3>${icon("shield")}</div>
          ${summaryRows.map((r) => `<div class="fr-summary-row"><span>${esc(r.label)}</span><strong>${bind(r.value)}</strong></div>`).join("")}
          ${computed === "date-days" ? `<div class="fr-summary-total"><span>${esc(summary.unit || "Total duration")}</span><strong><span data-computed="days" data-start="${esc(summary.startField || "")}" data-end="${esc(summary.endField || "")}">0</span> days</strong></div>` : ""}
          ${computed === "amount" ? `<div class="fr-summary-total"><span>${esc(summary.unit || "Estimated total")}</span><strong><span data-computed="amount" data-qty="${esc(summary.quantityField || "")}" data-rate="${esc(summary.rate ?? "")}">0</span></strong></div>` : ""}
          ${summary.note ? `<p class="fr-summary-note">${esc(summary.note)}</p>` : ""}
          <div class="fr-summary-help">${icon("sparkle", "fr-ico fr-ico-sm")}<span>Your progress is saved as you move through the flow.</span></div>
        </aside>`
      : ""
  return `<section class="fr-section fr-section-tight fr-reveal">
    <div class="fr-form-layout ${summaryHtml ? "has-aside" : ""}">
      <div class="fr-form-card">
        ${block.title ? `<h2>${esc(block.title)}</h2>` : ""}
        ${block.description ? `<p class="fr-form-desc">${esc(block.description)}</p>` : ""}
        <form class="fr-form" id="${esc(formId)}" data-form data-success-view="${esc(successView)}" novalidate>
          <div class="fr-form-grid">${inputHtml}</div>
          <div class="fr-form-actions">
            ${back.label ? `<button type="button" class="fr-btn fr-btn-soft" data-goto="${esc(back.view || "")}">${esc(back.label)}</button>` : ""}
            <button type="submit" class="fr-btn fr-btn-primary">${esc(block.submitLabel || "Continue")}${icon("arrow", "fr-ico fr-ico-sm")}</button>
          </div>
        </form>
        <div class="fr-success-inline" data-success-inline hidden>
          <span class="fr-success-ico">${icon("check")}</span>
          <h3>All set</h3>
          <p>${esc(block.successMessage || "Your details were saved.")}</p>
        </div>
      </div>
      ${summaryHtml}
    </div>
  </section>`
}

function renderTable(block: SpecBlock, view: SpecView): string {
  const columns = arr<Record<string, unknown>>(block.columns)
  const rows = arr<Record<string, unknown>>(block.rows)
  const filters = arr<Record<string, unknown>>(block.filters)
  const actions = arr<Record<string, unknown>>(block.actions)
  const statusKey = str(block.statusKey, "status")
  const primary = obj(block.primaryAction)
  const modalFields = arr<Record<string, unknown>>(primary.fields)
  const tid = `table-${view.id}-${slugify(str(block.title || "rows"))}`
  const modalId = `modal-${view.id}`
  return `<section class="fr-section fr-section-tight fr-reveal">
    <div class="fr-table-panel" data-table-block data-table-id="${esc(tid)}">
      <div class="fr-table-head">
        <div><h3>${esc(block.title || "Records")}</h3>${block.description ? `<p class="fr-panel-sub">${esc(block.description)}</p>` : ""}</div>
        <div class="fr-table-tools">
          <div class="fr-search-wrap">${icon("search", "fr-ico fr-ico-sm")}<input type="search" class="fr-search" placeholder="${esc(block.searchPlaceholder || "Search…")}" aria-label="Search records" /></div>
          ${filters
            .map(
              (f) => `<select class="fr-filter fr-input" data-filter-key="${esc(f.key)}" aria-label="${esc(f.label)}"><option value="__all__">All ${esc(str(f.label).toLowerCase())}</option>${arr(f.options)
                .map((o) => `<option value="${esc(o)}">${esc(o)}</option>`)
                .join("")}</select>`
            )
            .join("")}
          ${primary.label ? `<button type="button" class="fr-btn fr-btn-primary fr-btn-sm" data-modal-open="${esc(modalId)}">${icon("plus", "fr-ico fr-ico-sm")}${esc(primary.label)}</button>` : ""}
        </div>
      </div>
      <div class="fr-table-wrap">
        <table class="fr-table">
          <thead><tr>${columns.map((c) => `<th>${esc(c.label)}</th>`).join("")}${actions.length > 0 ? "<th></th>" : ""}</tr></thead>
          <tbody>
            ${rows
              .map((row) => {
                return `<tr data-row>${columns
                  .map((col) => {
                    const key = str(col.key)
                    const raw = str(row[key])
                    const type = str(col.type)
                    if (type === "badge" || key === statusKey) {
                      return `<td data-cell="${esc(key)}"><span class="fr-badge fr-badge-${statusTone(raw)}" data-status-cell="${esc(key)}">${esc(raw || "—")}</span></td>`
                    }
                    if (type === "avatar") {
                      return `<td><span class="fr-person"><span class="fr-avatar">${esc(initials(raw))}</span><span>${esc(raw || "—")}</span></span></td>`
                    }
                    if (type === "money") {
                      return `<td class="fr-num">${esc(raw || "—")}</td>`
                    }
                    return `<td>${esc(raw || "—")}</td>`
                  })
                  .join("")}${actions.length > 0 ? `<td class="fr-cell-actions">${actions.map((a) => `<button type="button" class="fr-row-btn tone-${esc(str(a.tone, "neutral"))}" data-row-action data-set-status="${esc(a.setStatus || a.label)}" data-status-key="${esc(statusKey)}" data-label="${esc(a.label)}">${esc(a.label)}</button>`).join("")}</td>` : ""}</tr>`
              })
              .join("")}
          </tbody>
        </table>
        <div class="fr-table-empty" data-table-empty hidden><span class="fr-empty-ico">${icon("search")}</span><div><strong>No matches found</strong><p>Try a different search or filter.</p></div><button type="button" class="fr-btn fr-btn-soft fr-btn-sm" data-reset-table>Clear filters</button></div>
      </div>
      <div class="fr-table-foot"><span data-table-count>${rows.length} records</span><span class="fr-table-pager">Page 1 of 1</span></div>
    </div>
    ${primary.label ? `<div class="fr-modal-backdrop" id="${esc(modalId)}" hidden><div class="fr-modal" role="dialog" aria-modal="true" aria-label="${esc(primary.modalTitle || primary.label)}">
      <div class="fr-modal-head"><h3>${esc(primary.modalTitle || primary.label)}</h3><button type="button" class="fr-icon-btn" data-modal-close aria-label="Close">${icon("plus", "fr-ico fr-rotate-45")}</button></div>
      <form class="fr-form fr-modal-form" data-modal-form data-table-id="${esc(tid)}" data-modal-fields='${esc(JSON.stringify(modalFields))}' data-columns='${esc(JSON.stringify(columns.map((c) => ({ key: c.key, label: c.label, type: c.type || "text" }))))}' data-actions='${esc(JSON.stringify(actions.map((a) => ({ label: a.label, setStatus: a.setStatus || a.label, tone: a.tone || "neutral" }))))}' data-status-key="${esc(statusKey)}" novalidate>
        <div class="fr-form-grid">${modalFields
          .map((f, fieldIndex) => {
            const name = str(f.name)
            const type = str(f.type, "text")
            const id = `mf-${tp(name)}-${fieldIndex}`
            void fieldIndex
            const control =
              type === "select"
                ? `<select id="${esc(id)}" name="${esc(name)}" class="fr-input" ${f.required ? "required" : ""}><option value="__none__">Select…</option>${arr(f.options).map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join("")}</select>`
                : `<input id="${esc(id)}" name="${esc(name)}" type="${esc(type)}" class="fr-input" ${f.required ? "required" : ""} placeholder="${esc(f.label || "")}" />`
            return `<div class="fr-field"><label for="${esc(id)}">${esc(f.label || name)}${f.required ? ` <span class="fr-req">*</span>` : ""}</label>${control}<p class="fr-error" data-error-for="${esc(name)}" hidden></p></div>`
          })
          .join("")}</div>
        <div class="fr-form-actions"><button type="button" class="fr-btn fr-btn-soft" data-modal-close>Cancel</button><button type="submit" class="fr-btn fr-btn-primary">${esc(primary.label)}</button></div>
      </form>
    </div></div>` : ""}
  </section>`
}

function tp(name: string) {
  return slugify(name) || "field"
}
function renderConfirmation(block: SpecBlock): string {
  const rows = arr<Record<string, unknown>>(block.rows)
  const actions = arr<Record<string, unknown>>(block.actions)
  return `<section class="fr-section fr-confirm-wrap fr-reveal">
    <div class="fr-confirm-card">
      <span class="fr-success-ico">${icon("check")}</span>
      ${block.badge ? `<span class="fr-badge fr-badge-ok">${esc(block.badge)}</span>` : ""}
      <h2>${bind(block.title || "All done")}</h2>
      ${block.message ? `<p class="fr-confirm-msg">${bind(block.message)}</p>` : ""}
      ${rows.length > 0 ? `<div class="fr-confirm-rows">${rows.map((r) => `<div class="fr-summary-row"><span>${esc(r.label)}</span><strong>${bind(r.value)}</strong></div>`).join("")}</div>` : ""}
      ${block.note ? `<p class="fr-note">${esc(block.note)}</p>` : ""}
      ${actions.length > 0 ? `<div class="fr-confirm-actions">${actions.map((a) => button({ label: str(a.label), view: str(a.view), variant: a.primary ? undefined : "soft" })).join("")}</div>` : ""}
    </div>
  </section>`
}

function renderQuickActions(block: SpecBlock): string {
  const items = arr<Record<string, unknown>>(block.items)
  return `<section class="fr-section fr-section-tight fr-reveal">
    ${sectionHead(block)}
    <div class="fr-quick-grid">${items
      .map(
        (item) => `<button type="button" class="fr-quick-card" data-goto="${esc(item.view || "")}">
          <span class="fr-icon-badge">${icon(item.icon)}</span>
          <strong>${esc(item.title)}</strong>
          <span>${esc(item.text)}</span>
          ${icon("arrow", "fr-ico fr-ico-sm fr-quick-arrow")}
        </button>`
      )
      .join("")}</div>
  </section>`
}

function renderBlock(block: SpecBlock, view: SpecView): string {
  switch (block.type) {
    case "hero": return renderHero(block)
    case "stats": return renderStats(block)
    case "features": return renderFeatures(block)
    case "split": return renderSplit(block)
    case "steps": return renderSteps(block)
    case "testimonials": return renderTestimonials(block)
    case "pricing": return renderPricing(block)
    case "faq": return renderFaq(block)
    case "cta": return renderCta(block)
    case "form": return renderForm(block, view)
    case "table": return renderTable(block, view)
    case "chart": return renderChart(block)
    case "activity": return renderActivity(block)
    case "options": return renderOptions(block, view)
    case "confirmation": return renderConfirmation(block)
    case "quickActions": return renderQuickActions(block)
    case "notice": return renderNotice(block)
    default:
      return `<section class="fr-section fr-section-tight"><div class="fr-notice fr-notice-info">${icon("sparkle")}<div><strong>${esc(str(block.title, "Section"))}</strong><p>${esc(str(block.text || block.content || ""))}</p></div></div></section>`
  }
}

/* ───────────────────────── layout shells ───────────────────────── */

function navItems(spec: ArtifactSpec): { label: string; view: string; icon?: string }[] {
  const fromSpec = arr<Record<string, unknown>>(spec.nav?.items)
  if (fromSpec.length > 0) {
    return fromSpec.map((i) => ({ label: str(i.label), view: str(i.view), icon: str(i.icon) || undefined }))
  }
  return spec.views.map((v) => ({ label: v.navLabel || v.name, view: v.id, icon: v.icon }))
}

function renderLandingHeader(spec: ArtifactSpec, activeView: string): string {
  const items = navItems(spec).filter((n) => n.view !== activeView).slice(0, 4)
  const brand = spec.product.name
  return `<header class="fr-landing-header">
    <div class="fr-nav-inner">
      <button type="button" class="fr-brand" data-goto="${esc(activeView)}">
        <span class="fr-logo-mark">${esc(spec.product.logoMark || initials(brand))}</span>
        <span>${esc(brand)}</span>
      </button>
      <nav class="fr-nav-links" aria-label="Primary">
        ${items.map((item) => `<button type="button" class="fr-nav-link" data-goto="${esc(item.view)}">${esc(item.label)}</button>`).join("")}
      </nav>
      <div class="fr-nav-actions">
        <button type="button" class="fr-mobile-toggle" data-menu-toggle aria-label="Toggle menu">${icon("menu")}</button>
        ${button({ label: spec.product.tagline ? "Get started" : "Get started", view: spec.views.find((v) => v.id !== activeView)?.id || activeView, iconName: "arrow" })}
      </div>
    </div>
  </header>`
}

function renderAppShell(spec: ArtifactSpec, view: SpecView, activeView: string, content: string): string {
  const items = navItems(spec)
  const user = obj(spec.nav?.user)
  const userName = str(user.name, "Amina Wanjiku")
  const userRole = str(user.role, "Workspace owner")
  const title = view.title || view.name
  return `<div class="fr-app">
    <aside class="fr-sidebar" data-sidebar>
      <div class="fr-sidebar-head">
        <button type="button" class="fr-brand" data-goto="${esc(items[0]?.view || activeView)}">
          <span class="fr-logo-mark">${esc(spec.product.logoMark || initials(spec.product.name))}</span>
          <span>${esc(spec.product.name)}</span>
        </button>
        <button type="button" class="fr-icon-btn fr-sidebar-close" data-menu-close aria-label="Close menu">${icon("plus", "fr-ico fr-rotate-45")}</button>
      </div>
      <nav class="fr-side-nav" aria-label="Workspace">
        <span class="fr-side-label">Workspace</span>
        ${items
          .map(
            (item) => `<button type="button" class="fr-side-link ${item.view === activeView ? "is-active" : ""}" data-goto="${esc(item.view)}" ${item.view === activeView ? 'aria-current="page"' : ""}>${icon(item.icon || "layers", "fr-ico fr-ico-sm")}<span>${esc(item.label)}</span></button>`
          )
          .join("")}
      </nav>
      <div class="fr-side-card">
        <span class="fr-side-card-ico">${icon("sparkle", "fr-ico fr-ico-sm")}</span>
        <strong>${esc(spec.product.name)}</strong>
        <p>${esc(spec.product.tagline || "A calmer way to run the day-to-day.")}</p>
        ${spec.nav?.footerNote ? `<small>${esc(spec.nav.footerNote)}</small>` : ""}
      </div>
      <div class="fr-side-user">
        <span class="fr-avatar">${esc(initials(userName))}</span>
        <div><strong>${esc(userName)}</strong><span>${esc(userRole)}</span></div>
      </div>
    </aside>
    <div class="fr-main">
      <header class="fr-topbar">
        <div class="fr-topbar-left">
          <button type="button" class="fr-icon-btn fr-mobile-toggle" data-menu-toggle aria-label="Open menu">${icon("menu")}</button>
          <div class="fr-crumbs"><span>${esc(spec.product.name)}</span><i>/</i><strong>${esc(title)}</strong></div>
        </div>
        <div class="fr-topbar-right">
          <div class="fr-top-search">${icon("search", "fr-ico fr-ico-sm")}<input type="search" placeholder="Search ${esc(spec.product.name)}…" aria-label="Search workspace" data-global-search /></div>
          <button type="button" class="fr-icon-btn" data-toast="You're all caught up — no new notifications." aria-label="Notifications">${icon("bell", "fr-ico fr-ico-sm")}</button>
          <button type="button" class="fr-avatar fr-avatar-btn" data-toast="Signed in as ${esc(userName)}" aria-label="Account">${esc(initials(userName))}</button>
        </div>
      </header>
      <main class="fr-app-content">
        ${view.kind !== "landing" ? `<div class="fr-page-head fr-reveal"><div><h1>${esc(title)}</h1>${view.subtitle ? `<p>${esc(view.subtitle)}</p>` : ""}</div><div class="fr-actions">${view.kind === "dashboard" ? `<button type="button" class="fr-btn fr-btn-soft fr-btn-sm" data-toast="Report exported as CSV"><span>${icon("download", "fr-ico fr-ico-sm")}Export</span></button>` : ""}</div></div>` : ""}
        ${content}
      </main>
    </div>
  </div>`
}

function renderView(spec: ArtifactSpec, view: SpecView): string {
  const background = str(spec.style?.background, "glow")
  const kind = str(view.kind, "dashboard")
  const isLanding = kind === "landing"
  const blocksHtml = view.blocks.map((b) => renderBlock(b, view)).join("\n")
  const content = isLanding
    ? `${renderLandingHeader(spec, view.id)}
       <main class="fr-landing-main">
         ${!view.blocks.some((b) => b.type === "hero") ? `<div class="fr-landing-intro"><h1>${esc(view.title || spec.product.name)}</h1>${view.subtitle ? `<p class="fr-lede">${esc(view.subtitle)}</p>` : ""}</div>` : ""}
         ${blocksHtml}
       </main>
       <footer class="fr-footer">
         <div class="fr-footer-inner">
           <div><button type="button" class="fr-brand" data-goto="${esc(view.id)}"><span class="fr-logo-mark">${esc(spec.product.logoMark || initials(spec.product.name))}</span><span>${esc(spec.product.name)}</span></button><p>${esc(spec.product.tagline || spec.product.description || "")}</p></div>
           <div class="fr-footer-links">${navItems(spec).map((n) => `<button type="button" data-goto="${esc(n.view)}">${esc(n.label)}</button>`).join("")}</div>
           <small>© 2026 ${esc(spec.product.name)}. Prototype built with Frami.</small>
         </div>
       </footer>`
    : renderAppShell(spec, view, view.id, blocksHtml)

  // View root is a top-level section so the whole artifact has data-section blocks and data-view routing.
  const shellWrap = isLanding
    ? `<section data-section="view-${esc(view.id)}" data-view="${esc(view.id)}" class="fr-view fr-bg-${esc(background)} fr-kind-${esc(kind)}">${content}</section>`
    : `<section data-section="view-${esc(view.id)}" data-view="${esc(view.id)}" class="fr-view fr-bg-${esc(background)} fr-kind-${esc(kind)}">${content}</section>`
  return shellWrap
}

/* ───────────────────────── main renderer ───────────────────────── */

export function renderArtifact(spec: ArtifactSpec, designSystem: DesignSystem): { html: string; css: string } {
  // Ensure unique view ids and normalize
  const views = spec.views.map((v, i) => {
    const cleanId = slugify(v.id) || `view-${i + 1}`
    return { ...v, id: cleanId, kind: v.kind || "dashboard" }
  })
  const normalized: ArtifactSpec = { ...spec, views }
  const activeView = views[0]?.id ?? "landing"
  const htmlWithHidden = views
    .map((view) => {
      const out = renderView(normalized, view)
      if (view.id === activeView) return out
      return out.replace(/^<section /, "<section hidden ")
    })
    .join("\n")

  const css = ARTIFACT_CSS.replace(/__DENSITY__/g, designSystem.density || "comfortable")
  const html = `${htmlWithHidden}\n<script>${ARTIFACT_JS}</script>`
  return { html, css }
}

/* ───────────────────────── CSS ───────────────────────── */

const ARTIFACT_CSS = `
.fr-view { min-height: 100vh; color: var(--text); font-family: var(--font-body); line-height: 1.6; }
.fr-view[hidden], .fr-view [hidden] { display: none !important; }
.fr-view * { box-sizing: border-box; }
.fr-view h1, .fr-view h2, .fr-view h3 { font-family: var(--font-heading); font-weight: 500; letter-spacing: -0.02em; line-height: 1.05; margin: 0; color: var(--text); }
.fr-view h1 { font-size: clamp(2.8rem, 5.4vw, 5rem); font-weight: 400; letter-spacing: -0.03em; line-height: 0.98; }
.fr-view h2 { font-size: clamp(1.9rem, 3.2vw, 2.9rem); font-weight: 400; }
.fr-view h3 { font-size: 1.18rem; letter-spacing: -0.01em; line-height: 1.25; }
.fr-view p { color: var(--muted); margin: 0; }
.fr-view button, .fr-view input, .fr-view select, .fr-view textarea { font-family: var(--font-body); }
.fr-view button { cursor: pointer; }
.fr-view :focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; border-radius: 4px; }
.fr-ico { width: 20px; height: 20px; flex: none; display: inline-block; vertical-align: middle; }
.fr-ico-sm { width: 16px; height: 16px; }
.fr-ico-xs { width: 14px; height: 14px; }
.fr-rotate-45 { transform: rotate(45deg); }

.fr-bg-glow { background: radial-gradient(1000px 520px at 82% -6%, color-mix(in srgb, var(--primary) 13%, transparent), transparent 60%), radial-gradient(800px 480px at -10% 30%, color-mix(in srgb, var(--accent) 85%, transparent), transparent 62%), var(--bg); }
.fr-bg-grid { background-color: var(--bg); background-image: linear-gradient(color-mix(in srgb, var(--text) 5%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--text) 5%, transparent) 1px, transparent 1px), radial-gradient(900px 480px at 85% -10%, color-mix(in srgb, var(--primary) 11%, transparent), transparent 62%); background-size: 44px 44px, 44px 44px, auto; }
.fr-bg-dots { background-color: var(--bg); background-image: radial-gradient(color-mix(in srgb, var(--text) 11%, transparent) 1px, transparent 1px), radial-gradient(900px 480px at 10% 0%, color-mix(in srgb, var(--primary) 10%, transparent), transparent 60%); background-size: 20px 20px, auto; }
.fr-bg-mesh { background: radial-gradient(700px 420px at 12% 8%, color-mix(in srgb, var(--primary) 16%, transparent), transparent 62%), radial-gradient(720px 480px at 88% 18%, color-mix(in srgb, var(--accent) 95%, transparent), transparent 64%), var(--bg); }
.fr-bg-plain { background: var(--bg); }

/* landing */
.fr-landing-header { position: sticky; top: 0; z-index: 40; backdrop-filter: blur(16px); background: color-mix(in srgb, var(--bg) 78%, transparent); border-bottom: 1px solid color-mix(in srgb, var(--border) 70%, transparent); }
.fr-nav-inner { max-width: 1180px; margin: 0 auto; padding: 14px 24px; display: flex; align-items: center; justify-content: space-between; gap: 24px; }
.fr-brand { display: inline-flex; align-items: center; gap: 10px; background: none; border: 0; padding: 0; color: var(--text); font-family: var(--font-heading); font-size: 1.38rem; font-weight: 500; letter-spacing: -0.02em; }
.fr-logo-mark { width: 32px; height: 32px; border-radius: calc(var(--radius) * 0.85); display: inline-flex; align-items: center; justify-content: center; background: linear-gradient(145deg, var(--primary), color-mix(in srgb, var(--primary) 70%, #000)); color: #fff; font-family: var(--font-body); font-size: 0.78rem; font-weight: 600; letter-spacing: 0.02em; box-shadow: 0 8px 20px -10px color-mix(in srgb, var(--primary) 75%, transparent); flex: none; }
.fr-nav-links { display: flex; align-items: center; gap: 28px; }
.fr-nav-link { background: none; border: 0; padding: 4px 0; color: var(--muted); font-size: 0.9rem; transition: color 150ms ease-out; }
.fr-nav-link:hover { color: var(--text); }
.fr-nav-actions { display: flex; align-items: center; gap: 10px; }
.fr-mobile-toggle, .fr-icon-btn.fr-mobile-toggle { display: none; background: none; border: 1px solid var(--border); border-radius: calc(var(--radius) * 0.8); width: 38px; height: 38px; align-items: center; justify-content: center; color: var(--text); }
.fr-landing-main { max-width: 1180px; margin: 0 auto; padding: 0 24px 88px; }
.fr-landing-intro { padding: 72px 0 0; max-width: 760px; }
.fr-landing-intro h1 { margin-bottom: 18px; }
.fr-hero { display: grid; grid-template-columns: minmax(0, 1.02fr) minmax(0, 0.98fr); gap: clamp(28px, 5vw, 68px); align-items: center; padding: clamp(56px, 8vw, 104px) 0 clamp(48px, 6vw, 80px); }
.fr-hero-copy { display: flex; flex-direction: column; align-items: flex-start; }
.fr-kicker { display: inline-flex; align-items: center; gap: 8px; color: var(--primary); font-size: 0.82rem; font-weight: 500; letter-spacing: 0.01em; margin-bottom: 18px; }
.fr-kicker::before { content: ""; width: 22px; height: 1px; background: var(--primary); opacity: 0.7; }
.fr-hero h1 { margin-bottom: 22px; text-wrap: balance; }
.fr-lede { font-size: clamp(1rem, 1.35vw, 1.16rem); line-height: 1.65; max-width: 54ch; color: var(--muted); }
.fr-hero-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 28px; }
.fr-proof { margin-top: 18px; font-size: 0.84rem; color: var(--muted); }
.fr-hero-stats { display: flex; flex-wrap: wrap; gap: 28px; margin-top: 34px; padding-top: 22px; border-top: 1px solid var(--border); width: 100%; }
.fr-hero-stats div { display: flex; flex-direction: column; gap: 2px; }
.fr-hero-stats strong { font-family: var(--font-heading); font-size: 1.75rem; font-weight: 500; letter-spacing: -0.02em; line-height: 1; }
.fr-hero-stats span { font-size: 0.8rem; color: var(--muted); }
.fr-note { font-size: 0.8rem; color: var(--muted); margin-top: 12px; }
.fr-hero-visual { min-width: 0; }

.fr-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 44px; padding: 0 18px; border-radius: calc(var(--radius) * 0.9); border: 1px solid transparent; font-size: 0.86rem; font-weight: 500; text-decoration: none; transition: transform 140ms ease-out, box-shadow 180ms ease-out, background-color 160ms ease-out, border-color 160ms ease-out, filter 160ms ease-out; }
.fr-btn:active { transform: scale(0.975); }
.fr-btn-sm { height: 36px; padding: 0 12px; font-size: 0.8rem; }
.fr-btn-primary { background: linear-gradient(180deg, color-mix(in srgb, var(--primary) 94%, #fff), var(--primary)); color: #fff; border-color: color-mix(in srgb, var(--primary) 70%, #000); box-shadow: inset 0 1px 0 rgba(255,255,255,0.18), 0 12px 26px -16px color-mix(in srgb, var(--primary) 85%, transparent); }
.fr-btn-primary:hover { filter: brightness(1.04); box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 16px 34px -16px color-mix(in srgb, var(--primary) 85%, transparent); }
.fr-btn-soft { background: color-mix(in srgb, var(--surface) 82%, var(--bg)); color: var(--text); border-color: var(--border); }
.fr-btn-soft:hover { border-color: color-mix(in srgb, var(--text) 22%, var(--border)); background: var(--surface); }
.fr-btn-ghost { background: transparent; color: var(--text); border-color: transparent; }
.fr-btn-ghost:hover { background: color-mix(in srgb, var(--accent) 80%, transparent); }
.fr-icon-btn { width: 36px; height: 36px; display: inline-flex; align-items: center; justify-content: center; border-radius: calc(var(--radius) * 0.8); border: 1px solid var(--border); background: color-mix(in srgb, var(--surface) 70%, transparent); color: var(--muted); transition: all 150ms ease-out; }
.fr-icon-btn:hover { color: var(--text); border-color: color-mix(in srgb, var(--text) 20%, var(--border)); }

.fr-section { padding: clamp(40px, 6vw, 76px) 0; }
.fr-section-tight { padding: clamp(22px, 3vw, 36px) 0; }
.fr-sec-head { max-width: 680px; margin-bottom: clamp(22px, 3vw, 36px); }
.fr-sec-head h2 { margin-bottom: 12px; text-wrap: balance; }
.fr-sec-head p { font-size: 1rem; line-height: 1.65; max-width: 58ch; }
.fr-center { display: flex; justify-content: center; margin-bottom: 28px; }

.fr-feature-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
.fr-bento { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 18px; }
.fr-span-8 { grid-column: span 8; }
.fr-span-4 { grid-column: span 4; }
.fr-feature-card { background: linear-gradient(180deg, color-mix(in srgb, var(--surface) 97%, #fff), var(--surface)); border: 1px solid color-mix(in srgb, var(--border) 88%, transparent); border-radius: calc(var(--radius) * 1.3); padding: 24px; display: flex; flex-direction: column; gap: 10px; box-shadow: 0 1px 2px rgba(0,0,0,0.03), 0 20px 46px -38px rgba(0,0,0,0.3); transition: transform 200ms ease-out, box-shadow 200ms ease-out, border-color 200ms ease-out; }
.fr-feature-card:hover { transform: translateY(-3px); box-shadow: 0 26px 60px -36px rgba(0,0,0,0.35); border-color: color-mix(in srgb, var(--primary) 25%, var(--border)); }
.fr-feature-card.is-wide { padding: 28px; display: grid; grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr); grid-template-rows: auto auto 1fr; column-gap: 24px; align-items: start; }
.fr-feature-card.is-wide .fr-feature-top, .fr-feature-card.is-wide h3, .fr-feature-card.is-wide p { grid-column: 1; }
.fr-feature-card.is-wide .fr-feature-art { grid-column: 2; grid-row: 1 / span 3; align-self: stretch; min-height: 220px; }
.fr-feature-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 6px; }
.fr-icon-badge { width: 40px; height: 40px; border-radius: calc(var(--radius) * 0.95); display: inline-flex; align-items: center; justify-content: center; background: linear-gradient(145deg, color-mix(in srgb, var(--primary) 15%, var(--accent)), var(--accent)); border: 1px solid color-mix(in srgb, var(--primary) 12%, var(--border)); color: var(--primary); flex: none; }
.fr-chip-static { display: inline-flex; align-items: center; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--border); background: color-mix(in srgb, var(--accent) 55%, transparent); color: var(--muted); font-size: 0.72rem; font-weight: 500; }
.fr-feature-card p { font-size: 0.92rem; line-height: 1.6; max-width: 48ch; }
.fr-feature-art { overflow: hidden; border-radius: calc(var(--radius) * 1.1); }

.fr-split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(28px, 5vw, 64px); align-items: center; }
.fr-split.is-reverse .fr-split-copy { order: 2; }
.fr-split.is-reverse .fr-split-visual { order: 1; }
.fr-split-copy { display: flex; flex-direction: column; align-items: flex-start; gap: 16px; }
.fr-split-copy h2 { text-wrap: balance; }
.fr-checks { list-style: none; padding: 0; margin: 8px 0 0; display: flex; flex-direction: column; gap: 11px; }
.fr-checks li { display: flex; align-items: flex-start; gap: 10px; font-size: 0.93rem; color: var(--muted); }
.fr-checks li .fr-ico { color: var(--primary); margin-top: 2px; }

.fr-stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: 16px; }
.fr-stat-card { background: var(--surface); border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.2); padding: 20px 22px; display: flex; flex-direction: column; gap: 8px; box-shadow: 0 1px 2px rgba(0,0,0,0.025), 0 16px 40px -36px rgba(0,0,0,0.3); }
.fr-stat-label { font-size: 0.8rem; color: var(--muted); }
.fr-stat-value { font-family: var(--font-heading); font-size: clamp(1.9rem, 2.8vw, 2.5rem); font-weight: 500; line-height: 1; letter-spacing: -0.025em; }
.fr-stat-trend { font-size: 0.76rem; font-weight: 500; }
.fr-stat-trend.is-up { color: #1f8a5b; }
.fr-stat-trend.is-down { color: #c8372d; }

.fr-steps { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)); gap: 18px; counter-reset: none; }
.fr-step-card { display: flex; gap: 14px; align-items: flex-start; background: color-mix(in srgb, var(--surface) 70%, transparent); border: 1px solid color-mix(in srgb, var(--border) 80%, transparent); border-radius: calc(var(--radius) * 1.2); padding: 20px; }
.fr-step-num { width: 34px; height: 34px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; border: 1px solid color-mix(in srgb, var(--primary) 30%, var(--border)); color: var(--primary); background: var(--surface); font-weight: 500; font-size: 0.82rem; flex: none; }
.fr-step-card h3 { font-family: var(--font-body); font-size: 0.98rem; font-weight: 500; letter-spacing: 0; margin-bottom: 4px; }
.fr-step-card p { font-size: 0.88rem; line-height: 1.55; }

.fr-testimonial-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: 18px; }
.fr-testimonial-card { margin: 0; background: var(--surface); border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.3); padding: 24px; display: flex; flex-direction: column; gap: 20px; box-shadow: 0 18px 44px -40px rgba(0,0,0,0.35); }
.fr-testimonial-card blockquote { margin: 0; font-family: var(--font-heading); font-size: 1.28rem; line-height: 1.35; color: var(--text); font-weight: 400; }
.fr-testimonial-card figcaption { display: flex; align-items: center; gap: 11px; margin-top: auto; }
.fr-testimonial-card figcaption strong { display: block; font-size: 0.86rem; font-weight: 500; color: var(--text); }
.fr-testimonial-card figcaption span { display: block; font-size: 0.76rem; color: var(--muted); }
.fr-avatar { width: 36px; height: 36px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; background: linear-gradient(145deg, color-mix(in srgb, var(--primary) 16%, var(--accent)), var(--accent)); border: 1px solid color-mix(in srgb, var(--primary) 16%, var(--border)); color: color-mix(in srgb, var(--primary) 80%, var(--text)); font-size: 0.76rem; font-weight: 600; flex: none; }

.fr-segmented { display: inline-flex; align-items: center; gap: 3px; padding: 4px; border-radius: calc(var(--radius) * 1.05); border: 1px solid var(--border); background: color-mix(in srgb, var(--accent) 55%, var(--surface)); }
.fr-segment { appearance: none; border: 0; background: transparent; color: var(--muted); height: 34px; padding: 0 14px; border-radius: calc(var(--radius) * 0.8); font-size: 0.82rem; font-weight: 500; display: inline-flex; align-items: center; gap: 6px; transition: all 150ms ease-out; }
.fr-segment:hover { color: var(--text); }
.fr-segment.is-active { background: var(--surface); color: var(--text); box-shadow: 0 1px 2px rgba(0,0,0,0.08), 0 6px 18px -12px rgba(0,0,0,0.3); }
.fr-save { font-size: 0.66rem; font-weight: 500; color: var(--primary); background: color-mix(in srgb, var(--primary) 12%, transparent); padding: 2px 6px; border-radius: 999px; }

.fr-pricing-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; align-items: stretch; }
.fr-price-card { background: var(--surface); border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.4); padding: 26px; display: flex; flex-direction: column; gap: 14px; box-shadow: 0 1px 2px rgba(0,0,0,0.03), 0 20px 48px -40px rgba(0,0,0,0.3); }
.fr-price-card.is-featured { border-color: color-mix(in srgb, var(--primary) 45%, var(--border)); background: linear-gradient(180deg, color-mix(in srgb, var(--primary) 7%, var(--surface)), var(--surface)); box-shadow: 0 30px 70px -40px color-mix(in srgb, var(--primary) 55%, transparent); transform: translateY(-4px); }
.fr-price-card h3 { font-size: 1.05rem; font-family: var(--font-body); font-weight: 500; letter-spacing: 0; }
.fr-price-desc { font-size: 0.86rem; min-height: 2.6em; }
.fr-price { display: flex; align-items: baseline; gap: 6px; font-family: var(--font-heading); font-size: 2.5rem; font-weight: 500; letter-spacing: -0.025em; line-height: 1; color: var(--text); }
.fr-price small { font-family: var(--font-body); font-size: 0.78rem; font-weight: 400; color: var(--muted); letter-spacing: 0; }
.fr-price-cta { margin-top: auto; padding-top: 6px; }
.fr-price-cta .fr-btn { width: 100%; }
.fr-badge { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 999px; font-size: 0.72rem; font-weight: 500; border: 1px solid var(--border); background: color-mix(in srgb, var(--accent) 65%, transparent); color: var(--muted); width: fit-content; }
.fr-badge-accent { background: color-mix(in srgb, var(--primary) 13%, transparent); color: var(--primary); border-color: color-mix(in srgb, var(--primary) 28%, transparent); }
.fr-badge-ok { background: color-mix(in srgb, #1f8a5b 13%, transparent); color: #1f8a5b; border-color: color-mix(in srgb, #1f8a5b 26%, transparent); }
.fr-badge-warn { background: color-mix(in srgb, #b7791f 14%, transparent); color: #9a6418; border-color: color-mix(in srgb, #b7791f 26%, transparent); }
.fr-badge-bad { background: color-mix(in srgb, #c8372d 12%, transparent); color: #c8372d; border-color: color-mix(in srgb, #c8372d 26%, transparent); }

.fr-faq { max-width: 760px; display: flex; flex-direction: column; gap: 10px; }
.fr-faq-item { border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.1); background: color-mix(in srgb, var(--surface) 82%, transparent); overflow: hidden; }
.fr-faq-q { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 17px 20px; background: none; border: 0; text-align: left; color: var(--text); font-size: 0.95rem; font-weight: 500; }
.fr-faq-q .fr-ico { transition: transform 180ms ease-out; color: var(--muted); }
.fr-faq-q[aria-expanded="true"] .fr-ico { transform: rotate(45deg); }
.fr-faq-a { padding: 0 20px 18px; }
.fr-faq-a p { font-size: 0.9rem; line-height: 1.65; max-width: 62ch; }

.fr-cta-band { display: flex; align-items: center; justify-content: space-between; gap: 28px; flex-wrap: wrap; padding: clamp(26px, 4vw, 42px); border-radius: calc(var(--radius) * 1.5); border: 1px solid color-mix(in srgb, var(--primary) 22%, var(--border)); background: linear-gradient(120deg, color-mix(in srgb, var(--primary) 10%, var(--surface)), var(--surface) 55%, color-mix(in srgb, var(--accent) 75%, var(--surface))); box-shadow: 0 24px 60px -44px color-mix(in srgb, var(--primary) 50%, transparent); }
.fr-cta-band h2 { font-size: clamp(1.7rem, 2.7vw, 2.4rem); margin-bottom: 8px; max-width: 18ch; }
.fr-cta-band p { max-width: 48ch; font-size: 0.95rem; }

.fr-footer { border-top: 1px solid var(--border); background: color-mix(in srgb, var(--surface) 55%, var(--bg)); }
.fr-footer-inner { max-width: 1180px; margin: 0 auto; padding: 40px 24px 28px; display: grid; grid-template-columns: 1.4fr 1fr; gap: 24px; align-items: start; }
.fr-footer-inner p { margin-top: 10px; font-size: 0.86rem; max-width: 40ch; }
.fr-footer-links { display: flex; flex-wrap: wrap; gap: 18px; justify-content: flex-end; }
.fr-footer-links button { background: none; border: 0; color: var(--muted); font-size: 0.86rem; padding: 0; }
.fr-footer-links button:hover { color: var(--text); }
.fr-footer small { grid-column: 1 / -1; color: var(--muted); font-size: 0.76rem; padding-top: 18px; border-top: 1px solid var(--border); }

/* visual compositions */
.fr-visual { position: relative; min-height: 320px; display: flex; align-items: center; justify-content: center; }
.fr-browser { width: 100%; max-width: 520px; background: var(--surface); border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.6); overflow: hidden; box-shadow: 0 40px 90px -42px rgba(0,0,0,0.45), 0 2px 0 rgba(255,255,255,0.4) inset; transform: perspective(1200px) rotateY(-3deg) rotateX(1deg); }
.fr-browser-bar { display: flex; align-items: center; gap: 6px; padding: 10px 14px; border-bottom: 1px solid var(--border); background: color-mix(in srgb, var(--accent) 55%, var(--surface)); }
.fr-browser-bar i { width: 8px; height: 8px; border-radius: 50%; background: color-mix(in srgb, var(--muted) 40%, transparent); display: block; }
.fr-url-pill { margin-left: 8px; flex: 1; height: 12px; border-radius: 999px; background: color-mix(in srgb, var(--bg) 70%, transparent); max-width: 160px; }
.fr-dash { display: grid; grid-template-columns: 104px minmax(0, 1fr); min-height: 270px; }
.fr-dash-side { border-right: 1px solid var(--border); padding: 14px 10px; display: flex; flex-direction: column; gap: 10px; background: color-mix(in srgb, var(--surface) 70%, var(--bg)); }
.fr-dot-brand { width: 22px; height: 22px; border-radius: 7px; background: var(--primary); margin-bottom: 4px; }
.fr-dash-main { padding: 14px; display: flex; flex-direction: column; gap: 10px; }
.fr-dash-head { display: flex; align-items: center; justify-content: space-between; }
.fr-mini-btn { width: 54px; height: 18px; border-radius: 6px; background: var(--primary); display: inline-block; }
.fr-dash-kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.fr-dash-kpi { border: 1px solid var(--border); border-radius: 10px; padding: 9px; background: var(--bg); display: flex; flex-direction: column; gap: 5px; }
.fr-dash-kpi strong { font-family: var(--font-heading); font-size: 0.95rem; line-height: 1; color: var(--text); }
.fr-dash-chart { border: 1px solid var(--border); border-radius: 10px; padding: 8px; background: var(--bg); }
.fr-dash-rows { display: flex; flex-direction: column; gap: 6px; padding: 4px 2px; }
.fr-skel { display: block; height: 7px; border-radius: 999px; background: color-mix(in srgb, var(--muted) 24%, transparent); }
.fr-skel.w80 { width: 80%; } .fr-skel.w70 { width: 70%; } .fr-skel.w65 { width: 65%; } .fr-skel.w60 { width: 60%; } .fr-skel.w55 { width: 55%; } .fr-skel.w50 { width: 50%; } .fr-skel.w45 { width: 45%; } .fr-skel.w40 { width: 40%; } .fr-skel.w35 { width: 35%; } .fr-skel.w30 { width: 30%; } .fr-skel.w25 { width: 25%; }
.fr-float-card { position: absolute; display: flex; align-items: center; gap: 10px; background: color-mix(in srgb, var(--surface) 94%, transparent); backdrop-filter: blur(12px); border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.15); padding: 10px 13px; box-shadow: 0 20px 44px -24px rgba(0,0,0,0.4); z-index: 2; animation: frFloat 6s ease-in-out infinite; }
.fr-float-card strong { display: block; font-size: 0.78rem; font-weight: 500; color: var(--text); line-height: 1.2; }
.fr-float-card span { display: block; font-size: 0.68rem; color: var(--muted); }
.fr-float-ico { width: 28px; height: 28px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; background: color-mix(in srgb, var(--primary) 13%, var(--accent)); color: var(--primary); flex: none; }
.fr-float-a { top: 8%; left: -4%; animation-delay: -1.2s; }
.fr-float-b { bottom: 7%; right: -3%; animation-delay: -3.1s; }
@keyframes frFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }
.fr-visual-phone .fr-phone { width: 240px; border-radius: 34px; border: 1px solid color-mix(in srgb, var(--text) 25%, var(--border)); background: var(--surface); padding: 14px; box-shadow: 0 40px 90px -36px rgba(0,0,0,0.5); transform: rotate(-2deg); display: flex; flex-direction: column; gap: 9px; }
.fr-phone-bar { width: 64px; height: 5px; border-radius: 999px; background: color-mix(in srgb, var(--muted) 35%, transparent); margin: 0 auto 6px; }
.fr-phone-hero { border-radius: 16px; padding: 14px; background: linear-gradient(145deg, color-mix(in srgb, var(--primary) 14%, var(--accent)), var(--accent)); display: flex; flex-direction: column; gap: 8px; }
.fr-pill-skel { width: 68px; height: 20px; border-radius: 999px; background: var(--primary); margin-top: 4px; }
.fr-phone-row { display: flex; align-items: center; gap: 9px; border: 1px solid var(--border); border-radius: 12px; padding: 9px; }
.fr-phone-row > div { flex: 1; display: flex; flex-direction: column; gap: 5px; }
.fr-avatar-skel { width: 24px; height: 24px; border-radius: 50%; background: color-mix(in srgb, var(--primary) 22%, var(--accent)); display: block; flex: none; }
.fr-avatar-skel.alt { background: color-mix(in srgb, #1f8a5b 25%, var(--accent)); }
.fr-avatar-skel.alt2 { background: color-mix(in srgb, #b7791f 25%, var(--accent)); }
.fr-tick { color: #1f8a5b; width: 16px; height: 16px; display: inline-flex; }
.fr-phone-cta { height: 34px; border-radius: 11px; background: var(--primary); margin-top: 2px; opacity: 0.9; }
.fr-stack-card { position: absolute; width: min(340px, 84%); background: var(--surface); border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.4); padding: 20px; box-shadow: 0 34px 80px -36px rgba(0,0,0,0.45); display: flex; flex-direction: column; gap: 12px; }
.fr-stack-card.back2 { transform: rotate(-5deg) translate(-14px, 10px); opacity: 0.55; }
.fr-stack-card.back1 { transform: rotate(4deg) translate(12px, -4px); opacity: 0.8; }
.fr-stack-card.main { position: relative; z-index: 2; }
.fr-stack-row { display: flex; align-items: center; gap: 10px; padding: 9px 0; border-bottom: 1px solid color-mix(in srgb, var(--border) 75%, transparent); }
.fr-stack-row:last-of-type { border-bottom: 0; }
.fr-stack-row > div { flex: 1; display: flex; flex-direction: column; gap: 5px; }
.fr-stack-footer { display: flex; align-items: center; justify-content: space-between; margin-top: 2px; }
.fr-chart-card { width: min(360px, 100%); background: var(--surface); border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.4); padding: 20px; box-shadow: 0 34px 80px -38px rgba(0,0,0,0.42); display: flex; flex-direction: column; gap: 12px; }
.fr-big-num { display: block; font-family: var(--font-heading); font-size: 1.65rem; line-height: 1.1; color: var(--text); margin-top: 4px; }
.fr-chart-days { display: flex; justify-content: space-between; font-size: 0.66rem; color: var(--muted); }
.fr-visual-abstract .fr-orb { position: absolute; border-radius: 50%; filter: blur(2px); }
.fr-orb-1 { width: 220px; height: 220px; background: radial-gradient(circle at 35% 35%, color-mix(in srgb, var(--primary) 45%, transparent), transparent 68%); top: 4%; right: 6%; }
.fr-orb-2 { width: 180px; height: 180px; background: radial-gradient(circle at 65% 40%, color-mix(in srgb, var(--accent) 95%, transparent), transparent 70%); bottom: 4%; left: 4%; }
.fr-glass-card { position: relative; z-index: 2; width: min(300px, 86%); background: color-mix(in srgb, var(--surface) 78%, transparent); backdrop-filter: blur(16px); border: 1px solid color-mix(in srgb, var(--border) 80%, transparent); border-radius: calc(var(--radius) * 1.5); padding: 24px; box-shadow: 0 34px 80px -36px rgba(0,0,0,0.4); display: flex; flex-direction: column; gap: 10px; }
.fr-glass-card strong { font-family: var(--font-heading); font-size: 1.5rem; line-height: 1.2; font-weight: 500; }
.fr-glass-bars { display: flex; align-items: flex-end; gap: 7px; height: 50px; margin-top: 6px; }
.fr-glass-bars i { flex: 1; border-radius: 4px 4px 0 0; background: color-mix(in srgb, var(--primary) 55%, var(--accent)); display: block; }
.fr-glass-bars i:nth-child(1) { height: 42%; } .fr-glass-bars i:nth-child(2) { height: 72%; } .fr-glass-bars i:nth-child(3) { height: 100%; background: var(--primary); }

/* app shell */
.fr-app { display: grid; grid-template-columns: 248px minmax(0, 1fr); min-height: 100vh; }
.fr-sidebar { position: sticky; top: 0; height: 100vh; overflow-y: auto; display: flex; flex-direction: column; gap: 20px; padding: 20px 14px 16px; background: linear-gradient(180deg, color-mix(in srgb, var(--surface) 97%, var(--bg)), var(--surface)); border-right: 1px solid var(--border); z-index: 50; }
.fr-sidebar-head { display: flex; align-items: center; justify-content: space-between; padding: 0 6px; }
.fr-sidebar-close { display: none; }
.fr-side-nav { display: flex; flex-direction: column; gap: 3px; }
.fr-side-label { font-size: 0.7rem; font-weight: 500; letter-spacing: 0.08em; text-transform: uppercase; color: color-mix(in srgb, var(--muted) 80%, transparent); padding: 0 10px 6px; }
.fr-side-link { display: flex; align-items: center; gap: 10px; width: 100%; border: 0; background: transparent; color: var(--muted); padding: 10px 11px; border-radius: calc(var(--radius) * 0.85); font-size: 0.87rem; text-align: left; transition: all 150ms ease-out; }
.fr-side-link:hover { background: color-mix(in srgb, var(--accent) 72%, transparent); color: var(--text); }
.fr-side-link.is-active { background: color-mix(in srgb, var(--primary) 10%, var(--accent)); color: var(--text); font-weight: 500; box-shadow: inset 2px 0 0 var(--primary); }
.fr-side-link .fr-ico { color: color-mix(in srgb, var(--muted) 85%, var(--text)); }
.fr-side-link.is-active .fr-ico { color: var(--primary); }
.fr-side-card { margin-top: auto; border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.15); padding: 15px; background: linear-gradient(160deg, color-mix(in srgb, var(--accent) 70%, var(--surface)), var(--surface)); display: flex; flex-direction: column; gap: 6px; }
.fr-side-card-ico { width: 28px; height: 28px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; background: color-mix(in srgb, var(--primary) 14%, transparent); color: var(--primary); }
.fr-side-card strong { font-size: 0.82rem; font-weight: 500; color: var(--text); }
.fr-side-card p { font-size: 0.76rem; line-height: 1.45; }
.fr-side-card small { font-size: 0.7rem; color: var(--muted); padding-top: 6px; border-top: 1px solid var(--border); }
.fr-side-user { display: flex; align-items: center; gap: 10px; padding: 12px 8px 2px; border-top: 1px solid var(--border); }
.fr-side-user strong { display: block; font-size: 0.8rem; font-weight: 500; color: var(--text); line-height: 1.25; }
.fr-side-user span { display: block; font-size: 0.7rem; color: var(--muted); }
.fr-main { min-width: 0; display: flex; flex-direction: column; }
.fr-topbar { position: sticky; top: 0; z-index: 30; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 13px clamp(18px, 3vw, 34px); border-bottom: 1px solid color-mix(in srgb, var(--border) 75%, transparent); background: color-mix(in srgb, var(--bg) 82%, transparent); backdrop-filter: blur(16px); }
.fr-topbar-left, .fr-topbar-right { display: flex; align-items: center; gap: 10px; min-width: 0; }
.fr-crumbs { display: flex; align-items: center; gap: 8px; font-size: 0.82rem; color: var(--muted); min-width: 0; }
.fr-crumbs i { font-style: normal; opacity: 0.5; }
.fr-crumbs strong { color: var(--text); font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fr-top-search { display: flex; align-items: center; gap: 7px; height: 34px; padding: 0 11px; border: 1px solid var(--border); border-radius: calc(var(--radius) * 0.85); background: color-mix(in srgb, var(--surface) 72%, transparent); color: var(--muted); }
.fr-top-search input { border: 0; background: transparent; outline: none; width: 170px; font-size: 0.8rem; color: var(--text); }
.fr-avatar-btn { border: 0; cursor: pointer; }
.fr-app-content { width: 100%; max-width: 1280px; margin: 0 auto; padding: clamp(22px, 3vw, 34px) clamp(18px, 3vw, 34px) 56px; }
.fr-page-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 18px; flex-wrap: wrap; margin-bottom: 22px; }
.fr-page-head h1 { font-size: clamp(1.85rem, 2.8vw, 2.5rem); line-height: 1.05; }
.fr-page-head p { margin-top: 7px; font-size: 0.92rem; max-width: 60ch; }
.fr-actions { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }

/* forms */
.fr-form-layout { display: grid; grid-template-columns: minmax(0, 1fr); gap: clamp(18px, 2.5vw, 26px); align-items: start; }
.fr-form-layout.has-aside { grid-template-columns: minmax(0, 1.55fr) minmax(280px, 0.85fr); }
.fr-form-card { background: linear-gradient(180deg, color-mix(in srgb, var(--surface) 97%, #fff), var(--surface)); border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.35); padding: clamp(20px, 2.8vw, 28px); box-shadow: 0 1px 2px rgba(0,0,0,0.03), 0 24px 54px -42px rgba(0,0,0,0.32); }
.fr-form-card h2 { font-size: clamp(1.5rem, 2.2vw, 2rem); margin-bottom: 6px; }
.fr-form-desc { font-size: 0.9rem; line-height: 1.6; max-width: 60ch; margin-bottom: 20px; }
.fr-form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 18px; }
.fr-field { display: flex; flex-direction: column; gap: 6px; }
.fr-field.is-full { grid-column: 1 / -1; }
.fr-field label { font-size: 0.8rem; font-weight: 500; color: color-mix(in srgb, var(--text) 88%, var(--muted)); }
.fr-req { color: var(--primary); }
.fr-input { width: 100%; height: 44px; border-radius: calc(var(--radius) * 0.9); border: 1px solid color-mix(in srgb, var(--border) 95%, transparent); background: color-mix(in srgb, var(--surface) 82%, var(--bg)); color: var(--text); padding: 0 13px; font-size: 0.9rem; transition: border-color 150ms ease-out, box-shadow 150ms ease-out, background-color 150ms ease-out; }
textarea.fr-input { height: auto; min-height: 104px; padding: 11px 13px; line-height: 1.55; resize: vertical; }
select.fr-input { appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%236B665C' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 13px center; padding-right: 36px; }
.fr-input:hover { border-color: color-mix(in srgb, var(--text) 22%, var(--border)); }
.fr-input:focus { outline: none; border-color: var(--primary); background: var(--surface); box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 17%, transparent); }
.fr-input.is-invalid { border-color: #c8372d; box-shadow: 0 0 0 3px rgba(200,55,45,0.12); }
.fr-hint { font-size: 0.74rem; color: var(--muted); line-height: 1.45; }
.fr-error { font-size: 0.76rem; color: #c8372d; }
.fr-radio-row { display: flex; flex-wrap: wrap; gap: 8px; }
.fr-radio-pill { position: relative; display: inline-flex; }
.fr-radio-pill input { position: absolute; opacity: 0; inset: 0; cursor: pointer; }
.fr-radio-pill span { display: inline-flex; align-items: center; height: 38px; padding: 0 14px; border: 1px solid var(--border); border-radius: calc(var(--radius) * 0.85); font-size: 0.84rem; color: var(--muted); background: color-mix(in srgb, var(--surface) 70%, transparent); transition: all 150ms ease-out; }
.fr-radio-pill input:checked + span { border-color: var(--primary); background: color-mix(in srgb, var(--primary) 10%, var(--surface)); color: var(--text); font-weight: 500; }
.fr-form-actions { display: flex; align-items: center; justify-content: flex-end; gap: 10px; flex-wrap: wrap; margin-top: 22px; }
.fr-summary-card { position: sticky; top: 84px; border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.35); padding: 22px; background: linear-gradient(165deg, color-mix(in srgb, var(--accent) 78%, var(--surface)), var(--surface)); display: flex; flex-direction: column; gap: 4px; box-shadow: 0 20px 48px -42px rgba(0,0,0,0.3); }
.fr-summary-card .fr-panel-head { margin-bottom: 12px; }
.fr-summary-card .fr-panel-head .fr-ico { color: var(--primary); }
.fr-summary-row { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px dashed color-mix(in srgb, var(--border) 88%, transparent); font-size: 0.86rem; color: var(--muted); }
.fr-summary-row strong { color: var(--text); font-weight: 500; text-align: right; }
.fr-summary-row:last-of-type { border-bottom: 0; }
.fr-summary-total { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding-top: 13px; margin-top: 4px; border-top: 1px solid var(--border); font-size: 0.86rem; color: var(--muted); }
.fr-summary-total strong { font-family: var(--font-heading); font-size: 1.65rem; font-weight: 500; color: var(--text); letter-spacing: -0.02em; }
.fr-summary-note { font-size: 0.78rem; line-height: 1.5; margin-top: 10px; }
.fr-summary-help { display: flex; align-items: flex-start; gap: 8px; margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--border); font-size: 0.76rem; color: var(--muted); line-height: 1.5; }
.fr-summary-help .fr-ico { color: var(--primary); margin-top: 1px; }
.fr-success-inline { text-align: center; padding: 26px 10px 10px; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.fr-success-ico { width: 52px; height: 52px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; background: color-mix(in srgb, #1f8a5b 14%, var(--surface)); color: #1f8a5b; border: 1px solid color-mix(in srgb, #1f8a5b 25%, var(--border)); }
.fr-success-ico .fr-ico { width: 24px; height: 24px; }

/* tables, charts, activity */
.fr-table-panel, .fr-chart-panel, .fr-activity-panel { background: var(--surface); border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.35); box-shadow: 0 1px 2px rgba(0,0,0,0.03), 0 18px 44px -40px rgba(0,0,0,0.32); overflow: hidden; }
.fr-table-panel { overflow: visible; }
.fr-table-head { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; padding: 18px 20px; border-bottom: 1px solid var(--border); }
.fr-panel-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.fr-panel-head h3 { font-family: var(--font-body); font-size: 1rem; font-weight: 500; letter-spacing: 0; }
.fr-panel-sub { font-size: 0.8rem; color: var(--muted); margin-top: 4px; }
.fr-table-tools { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.fr-search-wrap { display: flex; align-items: center; gap: 7px; height: 36px; padding: 0 11px; border: 1px solid var(--border); border-radius: calc(var(--radius) * 0.85); background: color-mix(in srgb, var(--surface) 78%, var(--bg)); color: var(--muted); }
.fr-search-row .fr-search-wrap, .fr-search-wrap .fr-search { border: 0; background: transparent; outline: none; width: 170px; font-size: 0.8rem; color: var(--text); }
.fr-table-tools .fr-input { height: 36px; width: auto; min-width: 130px; font-size: 0.8rem; padding-left: 10px; }
.fr-table-wrap { overflow-x: auto; }
.fr-table { width: 100%; border-collapse: collapse; font-size: 0.86rem; }
.fr-table th { text-align: left; padding: 11px 18px; font-size: 0.72rem; font-weight: 500; letter-spacing: 0.05em; text-transform: uppercase; color: var(--muted); background: color-mix(in srgb, var(--accent) 32%, transparent); border-bottom: 1px solid var(--border); white-space: nowrap; }
.fr-table td { padding: 13px 18px; border-bottom: 1px solid color-mix(in srgb, var(--border) 78%, transparent); color: var(--text); vertical-align: middle; }
.fr-table tbody tr { transition: background-color 120ms ease-out; }
.fr-table tbody tr:hover { background: color-mix(in srgb, var(--accent) 38%, transparent); }
.fr-table tbody tr:last-child td { border-bottom: 0; }
.fr-table td.fr-num { font-variant-numeric: tabular-nums; }
.fr-person { display: inline-flex; align-items: center; gap: 9px; }
.fr-cell-actions { text-align: right; white-space: nowrap; }
.fr-row-btn { border: 1px solid var(--border); background: color-mix(in srgb, var(--surface) 78%, transparent); color: var(--muted); height: 28px; padding: 0 9px; border-radius: calc(var(--radius) * 0.7); font-size: 0.74rem; font-weight: 500; margin-left: 5px; transition: all 140ms ease-out; }
.fr-row-btn:hover { color: var(--text); border-color: color-mix(in srgb, var(--text) 20%, var(--border)); }
.fr-row-btn.tone-primary:hover { color: var(--primary); border-color: color-mix(in srgb, var(--primary) 35%, var(--border)); background: color-mix(in srgb, var(--primary) 7%, var(--surface)); }
.fr-row-btn.tone-danger:hover { color: #c8372d; border-color: color-mix(in srgb, #c8372d 35%, var(--border)); background: color-mix(in srgb, #c8372d 6%, var(--surface)); }
.fr-table-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 20px; border-top: 1px solid var(--border); font-size: 0.76rem; color: var(--muted); }
.fr-table-empty { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 38px 20px; text-align: center; color: var(--muted); }
.fr-table-empty strong { display: block; color: var(--text); font-weight: 500; font-size: 0.9rem; }
.fr-table-empty p { font-size: 0.8rem; margin-top: 2px; }
.fr-empty-ico { width: 42px; height: 42px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; background: var(--accent); color: var(--muted); }
.fr-chart-panel { padding: 20px 22px; }
.fr-chart-wrap { margin-top: 16px; }
.fr-chart-svg { width: 100%; height: auto; display: block; }
.fr-donut { width: 210px; height: 210px; margin: 0 auto; display: block; }
.fr-chart-labels { display: flex; justify-content: space-between; gap: 8px; margin-top: 10px; font-size: 0.72rem; color: var(--muted); }
.fr-activity-panel { padding: 20px 22px; }
.fr-activity-list { list-style: none; padding: 0; margin: 14px 0 0; display: flex; flex-direction: column; }
.fr-activity-list li { display: flex; align-items: flex-start; gap: 12px; padding: 12px 0; border-bottom: 1px solid color-mix(in srgb, var(--border) 78%, transparent); }
.fr-activity-list li:last-child { border-bottom: 0; padding-bottom: 0; }
.fr-activity-dot { width: 9px; height: 9px; border-radius: 50%; margin-top: 5px; background: var(--muted); flex: none; }
.fr-activity-dot.is-success { background: #1f8a5b; }
.fr-activity-dot.is-warning { background: #b7791f; }
.fr-activity-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.fr-activity-main strong { font-size: 0.86rem; font-weight: 500; color: var(--text); }
.fr-activity-main span { font-size: 0.78rem; color: var(--muted); }
.fr-activity-list time { font-size: 0.72rem; color: var(--muted); white-space: nowrap; }

/* options & quick actions */
.fr-options-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 14px; }
.fr-option-card { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 7px; text-align: left; border: 1px solid var(--border); background: var(--surface); border-radius: calc(var(--radius) * 1.25); padding: 18px; color: var(--text); transition: all 180ms ease-out; box-shadow: 0 1px 2px rgba(0,0,0,0.02); }
.fr-option-card:hover { border-color: color-mix(in srgb, var(--primary) 35%, var(--border)); transform: translateY(-2px); }
.fr-option-card strong { font-size: 0.95rem; font-weight: 500; }
.fr-option-text { font-size: 0.82rem; color: var(--muted); line-height: 1.5; }
.fr-option-foot { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; width: 100%; margin-top: auto; padding-top: 8px; border-top: 1px solid color-mix(in srgb, var(--border) 75%, transparent); }
.fr-option-foot b { font-family: var(--font-heading); font-size: 1.15rem; color: var(--text); font-weight: 500; }
.fr-option-foot small { font-size: 0.74rem; color: var(--muted); }
.fr-option-check { position: absolute; top: 14px; right: 14px; width: 22px; height: 22px; border-radius: 50%; border: 1px solid var(--border); display: inline-flex; align-items: center; justify-content: center; color: transparent; background: var(--bg); }
.fr-option-card[aria-pressed="true"] { border-color: var(--primary); background: color-mix(in srgb, var(--primary) 6%, var(--surface)); box-shadow: 0 0 0 1px var(--primary), 0 16px 36px -28px color-mix(in srgb, var(--primary) 60%, transparent); }
.fr-option-card[aria-pressed="true"] .fr-option-check { background: var(--primary); border-color: var(--primary); color: #fff; }
.fr-quick-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr)); gap: 12px; }
.fr-quick-card { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; text-align: left; border: 1px solid var(--border); background: var(--surface); border-radius: calc(var(--radius) * 1.15); padding: 17px 44px 17px 17px; color: var(--text); transition: all 180ms ease-out; }
.fr-quick-card:hover { border-color: color-mix(in srgb, var(--primary) 35%, var(--border)); transform: translateY(-2px); }
.fr-quick-card strong { font-size: 0.9rem; font-weight: 500; }
.fr-quick-card span:not(.fr-icon-badge) { font-size: 0.8rem; color: var(--muted); line-height: 1.45; }
.fr-quick-arrow { position: absolute; right: 15px; top: 50%; transform: translateY(-50%); color: var(--muted); transition: transform 160ms ease-out, color 160ms ease-out; }
.fr-quick-card:hover .fr-quick-arrow { transform: translate(3px, -50%); color: var(--primary); }

/* notices, modal, toast, confirmation */
.fr-notice { display: flex; gap: 11px; padding: 14px 16px; border-radius: calc(var(--radius) * 1.1); border: 1px solid var(--border); background: color-mix(in srgb, var(--accent) 55%, var(--surface)); margin-bottom: 14px; font-size: 0.86rem; }
.fr-notice .fr-ico { color: var(--primary); margin-top: 1px; }
.fr-notice strong { display: block; font-weight: 500; color: var(--text); font-size: 0.87rem; }
.fr-notice p { margin-top: 2px; font-size: 0.82rem; }
.fr-notice-success { border-color: color-mix(in srgb, #1f8a5b 25%, var(--border)); background: color-mix(in srgb, #1f8a5b 7%, var(--surface)); }
.fr-notice-success .fr-ico { color: #1f8a5b; }
.fr-notice-warning { border-color: color-mix(in srgb, #b7791f 28%, var(--border)); background: color-mix(in srgb, #b7791f 7%, var(--surface)); }
.fr-notice-warning .fr-ico { color: #b7791f; }
.fr-modal-backdrop { position: fixed; inset: 0; z-index: 80; background: color-mix(in srgb, var(--text) 35%, transparent); backdrop-filter: blur(6px); display: flex; align-items: center; justify-content: center; padding: 20px; }
.fr-modal { width: 100%; max-width: 520px; background: var(--surface); border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.5); padding: 24px; box-shadow: 0 40px 100px -30px rgba(0,0,0,0.5); animation: frModalIn 220ms cubic-bezier(.2,.8,.2,1) both; }
@keyframes frModalIn { from { opacity: 0; transform: translateY(10px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
.fr-modal-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
.fr-modal-head h3 { font-family: var(--font-heading); font-size: 1.4rem; font-weight: 500; }
.fr-toast { position: fixed; right: 22px; bottom: 22px; z-index: 95; background: var(--text); color: var(--bg); padding: 11px 15px; border-radius: calc(var(--radius) * 0.95); font-size: 0.84rem; box-shadow: 0 20px 50px -18px rgba(0,0,0,0.5); transform: translateY(16px); opacity: 0; pointer-events: none; transition: all 220ms ease-out; max-width: min(90vw, 380px); }
.fr-toast.is-show { transform: translateY(0); opacity: 1; }
.fr-confirm-wrap { display: flex; justify-content: center; }
.fr-confirm-card { width: 100%; max-width: 620px; background: linear-gradient(180deg, color-mix(in srgb, var(--surface) 97%, #fff), var(--surface)); border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.5); padding: clamp(28px, 4vw, 40px); text-align: center; display: flex; flex-direction: column; align-items: center; gap: 12px; box-shadow: 0 30px 70px -44px rgba(0,0,0,0.35); }
.fr-confirm-card h2 { font-size: clamp(1.8rem, 3vw, 2.4rem); }
.fr-confirm-msg { font-size: 0.95rem; max-width: 44ch; line-height: 1.65; }
.fr-confirm-rows { width: 100%; text-align: left; margin-top: 12px; border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.15); padding: 6px 16px; background: color-mix(in srgb, var(--accent) 45%, transparent); }
.fr-confirm-actions { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; margin-top: 14px; }

@media (max-width: 980px) {
  .fr-app { grid-template-columns: 1fr; }
  .fr-sidebar { position: fixed; inset: 0 auto 0 0; width: min(280px, 86vw); transform: translateX(-102%); transition: transform 220ms ease-out; box-shadow: 24px 0 60px -30px rgba(0,0,0,0.4); }
  .fr-sidebar.is-open { transform: translateX(0); }
  .fr-sidebar-close { display: inline-flex; }
  .fr-mobile-toggle, .fr-icon-btn.fr-mobile-toggle { display: inline-flex; }
  .fr-form-layout.has-aside { grid-template-columns: 1fr; }
  .fr-summary-card { position: static; }
  .fr-hero { grid-template-columns: 1fr; padding-top: 44px; }
  .fr-hero-visual { order: 2; }
  .fr-split { grid-template-columns: 1fr; }
  .fr-split.is-reverse .fr-split-copy { order: 1; }
  .fr-split.is-reverse .fr-split-visual { order: 2; }
  .fr-feature-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .fr-bento { grid-template-columns: 1fr; }
  .fr-span-8, .fr-span-4 { grid-column: auto; }
  .fr-feature-card.is-wide { display: flex; }
  .fr-feature-card.is-wide .fr-feature-art { min-height: 180px; }
  .fr-pricing-grid { grid-template-columns: 1fr; max-width: 460px; margin: 0 auto; }
  .fr-price-card.is-featured { transform: none; }
  .fr-top-search { display: none; }
}
@media (max-width: 700px) {
  .fr-nav-inner { padding: 12px 16px; }
  .fr-nav-links { display: none; position: absolute; top: 100%; left: 0; right: 0; background: var(--surface); border-bottom: 1px solid var(--border); padding: 14px 18px; flex-direction: column; align-items: flex-start; gap: 12px; box-shadow: 0 20px 40px -24px rgba(0,0,0,0.3); }
  .fr-nav-links.is-open { display: flex; }
  .fr-landing-main { padding: 0 16px 64px; }
  .fr-hero { gap: 28px; }
  .fr-hero h1 { font-size: clamp(2.4rem, 11vw, 3.4rem); }
  .fr-feature-grid { grid-template-columns: 1fr; }
  .fr-form-grid { grid-template-columns: 1fr; }
  .fr-footer-inner { grid-template-columns: 1fr; padding: 32px 16px 24px; }
  .fr-footer-links { justify-content: flex-start; }
  .fr-app-content { padding: 18px 16px 42px; }
  .fr-topbar { padding: 11px 14px; }
  .fr-crumbs span, .fr-crumbs i { display: none; }
  .fr-table-head { padding: 14px 16px; }
  .fr-table th, .fr-table td { padding: 10px 14px; }
  .fr-visual { min-height: 270px; }
  .fr-browser { transform: none; }
  .fr-float-a { left: 0; }
  .fr-float-b { right: 0; }
  .fr-modal { padding: 20px; }
  .fr-toast { left: 16px; right: 16px; bottom: 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .fr-view *, .fr-view *::before, .fr-view *::after { animation-duration: 0.001ms !important; animation-iteration-count: 1 !important; transition-duration: 0.001ms !important; scroll-behavior: auto !important; }
}
.fr-reveal { animation: frReveal 620ms cubic-bezier(.22,.7,.2,1) both; }
.fr-reveal:nth-child(2) { animation-delay: 70ms; }
.fr-reveal:nth-child(3) { animation-delay: 120ms; }
.fr-reveal:nth-child(4) { animation-delay: 170ms; }
@keyframes frReveal { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
`

/* ───────────────────────── runtime JS ───────────────────────── */

const ARTIFACT_JS = `
(function () {
  var state = { view: "", fields: {}, choice: null };
  var views = Array.prototype.slice.call(document.querySelectorAll("[data-view]"));
  var toastEl = document.createElement("div");
  toastEl.className = "fr-toast";
  toastEl.setAttribute("role", "status");
  toastEl.setAttribute("aria-live", "polite");
  document.body.appendChild(toastEl);
  var toastTimer = null;
  function notify(message) {
    toastEl.textContent = message;
    toastEl.classList.add("is-show");
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove("is-show"); }, 2400);
  }
  function syncBindings() {
    var binds = document.querySelectorAll("[data-bind]");
    for (var i = 0; i < binds.length; i++) {
      var key = binds[i].getAttribute("data-bind") || "";
      if (key === "choice") {
        binds[i].textContent = state.choice || "—";
      } else if (key.indexOf("field:") === 0) {
        var value = state.fields[key.slice(6)];
        binds[i].textContent = value ? value : "—";
      }
    }
  }
  function showView(id, push) {
    if (!id) return;
    var found = false;
    for (var i = 0; i < views.length; i++) {
      var active = views[i].getAttribute("data-view") === id;
      if (active) { views[i].removeAttribute("hidden"); found = true; }
      else views[i].setAttribute("hidden", "");
    }
    if (!found) return;
    state.view = id;
    syncBindings();
    var links = document.querySelectorAll("[data-goto]");
    for (var j = 0; j < links.length; j++) {
      var target = links[j].getAttribute("data-goto");
      if (links[j].classList.contains("fr-side-link") || links[j].classList.contains("fr-nav-link")) {
        if (target === id) { links[j].classList.add("is-active"); if (links[j].tagName === "BUTTON") links[j].setAttribute("aria-current", "page"); }
        else { links[j].classList.remove("is-active"); links[j].removeAttribute("aria-current"); }
      }
    }
    if (push !== false) window.scrollTo(0, 0);
    var side = document.querySelector("[data-sidebar]");
    if (side) side.classList.remove("is-open");
    var menus = document.querySelectorAll(".fr-nav-links");
    for (var k = 0; k < menus.length; k++) menus[k].classList.remove("is-open");
    syncComputed();
  }
  function showInitial() {
    var first = views.length ? views[0].getAttribute("data-view") : "";
    var target = window.location.hash && window.location.hash.length > 1 ? window.location.hash.slice(1) : first;
    var exists = false;
    for (var i = 0; i < views.length; i++) if (views[i].getAttribute("data-view") === target) exists = true;
    showView(exists ? target : first, false);
  }
  function syncComputed() {
    var dayEls = document.querySelectorAll('[data-computed="days"]');
    for (var i = 0; i < dayEls.length; i++) {
      var start = state.fields[dayEls[i].getAttribute("data-start") || ""];
      var end = state.fields[dayEls[i].getAttribute("data-end") || ""];
      var out = 0;
      if (start && end) {
        var a = new Date(start).getTime();
        var b = new Date(end).getTime();
        if (!isNaN(a) && !isNaN(b) && b >= a) out = Math.round((b - a) / 86400000) + 1;
      }
      dayEls[i].textContent = String(out);
    }
    var amtEls = document.querySelectorAll('[data-computed="amount"]');
    for (var j = 0; j < amtEls.length; j++) {
      var qty = Number(state.fields[amtEls[j].getAttribute("data-qty") || ""] || 0);
      var rate = Number(amtEls[j].getAttribute("data-rate") || 0);
      amtEls[j].textContent = "KES " + Math.round(qty * rate).toLocaleString();
    }
  }
  function setError(form, name, message) {
    var el = form.querySelector('[data-error-for="' + name + '"]');
    if (!el) return;
    if (message) { el.textContent = message; el.removeAttribute("hidden"); }
    else { el.textContent = ""; el.setAttribute("hidden", ""); }
  }
  function validateForm(form) {
    var inputs = form.querySelectorAll("input, select, textarea");
    var valid = true;
    var firstBad = null;
    for (var i = 0; i < inputs.length; i++) {
      var input = inputs[i];
      var name = input.getAttribute("name");
      if (!name) continue;
      var required = input.hasAttribute("required");
      var value = input.type === "radio" ? (form.querySelector('input[name="' + name + '"]:checked') ? "on" : "") : String(input.value || "").trim();
      if (input.tagName === "SELECT" && value === "__none__") value = "";
      var error = "";
      if (required && !value) error = "This field is required.";
      if (!error && input.type === "email" && value && value.indexOf("@") < 1) error = "Enter a valid email address.";
      if (!error && input.type === "number" && required && (isNaN(Number(value)) || Number(value) <= 0)) error = "Enter a valid number.";
      if (error) { valid = false; if (!firstBad) firstBad = input; }
      setError(form, name, error);
      input.classList.toggle("is-invalid", Boolean(error));
    }
    if (firstBad && firstBad.focus) firstBad.focus();
    return valid;
  }
  function readForm(form) {
    var inputs = form.querySelectorAll("input, select, textarea");
    for (var i = 0; i < inputs.length; i++) {
      var input = inputs[i];
      var name = input.getAttribute("name");
      if (!name) continue;
      if (input.type === "radio") {
        if (input.checked) state.fields[name] = input.value;
      } else {
        var stored = String(input.value || "");
        if (stored === "__none__") stored = "";
        state.fields[name] = stored;
      }
    }
  }
  document.addEventListener("click", function (event) {
    var el = event.target instanceof Element ? event.target : null;
    if (!el) return;
    var gotoEl = el.closest("[data-goto]");
    if (gotoEl) {
      event.preventDefault();
      var target = gotoEl.getAttribute("data-goto") || "";
      if (target) showView(target);
      return;
    }
    var toastBtn = el.closest("[data-toast]");
    if (toastBtn) { event.preventDefault(); notify(toastBtn.getAttribute("data-toast") || ""); return; }
    var menuBtn = el.closest("[data-menu-toggle]");
    if (menuBtn) {
      var side = document.querySelector("[data-sidebar]");
      var nav = el.closest(".fr-view") ? el.closest(".fr-view").querySelector(".fr-nav-links") : null;
      if (side) side.classList.add("is-open");
      if (nav) nav.classList.toggle("is-open");
      return;
    }
    var closeBtn = el.closest("[data-menu-close]");
    if (closeBtn) { var sb = document.querySelector("[data-sidebar]"); if (sb) sb.classList.remove("is-open"); return; }
    var faqBtn = el.closest("[data-faq]");
    if (faqBtn) {
      var faqId = faqBtn.getAttribute("data-faq-target");
      var answer = document.getElementById(faqId || "");
      var expanded = faqBtn.getAttribute("aria-expanded") === "true";
      faqBtn.setAttribute("aria-expanded", expanded ? "false" : "true");
      if (answer) { if (expanded) answer.setAttribute("hidden", ""); else answer.removeAttribute("hidden"); }
      return;
    }
    var billBtn = el.closest("[data-billing]");
    if (billBtn) {
      var mode = billBtn.getAttribute("data-billing");
      var group = billBtn.closest(".fr-segmented");
      if (group) {
        var segs = group.querySelectorAll("[data-billing]");
        for (var s = 0; s < segs.length; s++) segs[s].classList.toggle("is-active", segs[s] === billBtn);
        var view = billBtn.closest("[data-view]") || document;
        var prices = view.querySelectorAll(".fr-price > span[data-monthly]");
        for (var p = 0; p < prices.length; p++) {
          var val = mode === "annual" ? prices[p].getAttribute("data-annual") : prices[p].getAttribute("data-monthly");
          prices[p].textContent = val || "";
        }
      }
      return;
    }
    var optBtn = el.closest("[data-option]");
    if (optBtn) {
      var grid = optBtn.closest("[data-options]");
      var cards = grid ? grid.querySelectorAll("[data-option]") : [];
      for (var c = 0; c < cards.length; c++) cards[c].setAttribute("aria-pressed", cards[c] === optBtn ? "true" : "false");
      state.choice = optBtn.getAttribute("data-value") || "";
      syncBindings();
      return;
    }
    var continueBtn = el.closest("[data-continue]");
    if (continueBtn) {
      if (!state.choice) {
        var opts = continueBtn.closest(".fr-view").querySelectorAll("[data-option]");
        if (opts.length && opts[0]) { opts[0].setAttribute("aria-pressed", "true"); state.choice = opts[0].getAttribute("data-value") || ""; }
      }
      showView(continueBtn.getAttribute("data-continue-view") || "");
      return;
    }
    var modalOpen = el.closest("[data-modal-open]");
    if (modalOpen) {
      var modal = document.getElementById(modalOpen.getAttribute("data-modal-open") || "");
      if (modal) modal.removeAttribute("hidden");
      return;
    }
    var modalClose = el.closest("[data-modal-close]");
    if (modalClose) {
      var backdrop = modalClose.closest(".fr-modal-backdrop");
      if (backdrop) backdrop.setAttribute("hidden", "");
      return;
    }
    var rowAction = el.closest("[data-row-action]");
    if (rowAction) {
      var tr = rowAction.closest("tr");
      var statusKey = rowAction.getAttribute("data-status-key") || "status";
      var newStatus = rowAction.getAttribute("data-set-status") || "Updated";
      if (tr) {
        var cell = tr.querySelector('[data-status-cell="' + statusKey + '"]');
        if (cell) {
          cell.textContent = newStatus;
          cell.className = "fr-badge fr-badge-" + statusToneJs(newStatus);
        } else {
          var statusTd = tr.querySelector('td[data-cell="' + statusKey + '"]');
          if (statusTd) {
            statusTd.innerHTML = "";
            var newBadge = document.createElement("span");
            newBadge.className = "fr-badge fr-badge-" + statusToneJs(newStatus);
            newBadge.setAttribute("data-status-cell", statusKey);
            newBadge.textContent = newStatus;
            statusTd.appendChild(newBadge);
          }
        }
        var tableBlock = tr.closest("[data-table-block]");
        if (tableBlock) filterTable(tableBlock);
      }
      notify((rowAction.getAttribute("data-label") || "Action") + " applied");
      return;
    }
    var resetBtn = el.closest("[data-reset-table]");
    if (resetBtn) {
      var block = resetBtn.closest("[data-table-block]");
      if (block) {
        var search = block.querySelector(".fr-search"); if (search) search.value = "";
        var filters = block.querySelectorAll(".fr-filter"); for (var f = 0; f < filters.length; f++) filters[f].value = "__all__";
        filterTable(block);
      }
      return;
    }
    var modal = el.classList && el.classList.contains("fr-modal-backdrop") ? el : null;
    if (modal) modal.setAttribute("hidden", "");
  });
  function statusToneJs(status) {
    var s = String(status || "").toLowerCase();
    if (/approv|paid|complete|success|active|resolved|today|done|confirmed|available/.test(s)) return "ok";
    if (/pending|await|review|progress|wait|scheduled|open/.test(s)) return "warn";
    if (/declin|reject|fail|overdue|cancel|urgent|blocked/.test(s)) return "bad";
    return "neutral";
  }
  document.addEventListener("input", function (event) {
    var el = event.target;
    if (!(el instanceof HTMLElement)) return;
    if (el.hasAttribute("name")) {
      var name = el.getAttribute("name") || "";
      if (el.tagName !== "INPUT" || el.getAttribute("type") !== "radio") {
        state.fields[name] = el.value;
      }
      var form = el.closest("form");
      if (form) { setError(form, name, ""); el.classList.remove("is-invalid"); }
      syncComputed();
      syncBindings();
    }
    if (el.classList.contains("fr-search")) {
      var block = el.closest("[data-table-block]");
      if (block) filterTable(block);
    }
    if (el.hasAttribute("data-global-search")) {
      var q = String(el.value || "").toLowerCase();
      var blocks = document.querySelectorAll("[data-table-block]");
      for (var b = 0; b < blocks.length; b++) {
        var localSearch = blocks[b].querySelector(".fr-search");
        if (localSearch) { localSearch.value = q; filterTable(blocks[b]); }
      }
    }
  });
  document.addEventListener("change", function (event) {
    var el = event.target;
    if (el instanceof HTMLElement && el.classList.contains("fr-filter")) {
      var block = el.closest("[data-table-block]");
      if (block) filterTable(block);
    }
    if (el instanceof HTMLInputElement && el.type === "radio" && el.name) {
      state.fields[el.name] = el.value;
      syncBindings();
    }
  });
  function filterTable(block) {
    var query = String((block.querySelector(".fr-search") || {}).value || "").toLowerCase();
    var filters = block.querySelectorAll(".fr-filter");
    var rows = block.querySelectorAll("[data-row]");
    var visible = 0;
    for (var i = 0; i < rows.length; i++) {
      var text = String(rows[i].textContent || "").toLowerCase();
      var ok = !query || text.indexOf(query) !== -1;
      for (var f = 0; f < filters.length; f++) {
        var val = filters[f].value;
        if (!val || val === "__all__") continue;
        var key = filters[f].getAttribute("data-filter-key") || "";
        var cell = rows[i].querySelector('[data-cell="' + key + '"]');
        var cellText = cell ? String(cell.textContent || "") : text;
        if (cellText.toLowerCase().indexOf(String(val).toLowerCase()) === -1) ok = false;
      }
      if (ok) { rows[i].removeAttribute("hidden"); visible++; }
      else rows[i].setAttribute("hidden", "");
    }
    var count = block.querySelector("[data-table-count]");
    if (count) count.textContent = visible + (visible === 1 ? " record" : " records");
    var empty = block.querySelector("[data-table-empty]");
    if (empty) { if (visible === 0) empty.removeAttribute("hidden"); else empty.setAttribute("hidden", ""); }
  }
  document.addEventListener("submit", function (event) {
    var form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    if (form.classList.contains("fr-modal-form")) {
      event.preventDefault();
      if (!validateForm(form)) return;
      readForm(form);
      var tableId = form.getAttribute("data-table-id") || "";
      var block = document.querySelector('[data-table-block][data-table-id="' + tableId + '"]');
      if (!block) return;
      var columns = [];
      var fieldsMeta = [];
      var actionsMeta = [];
      try { columns = JSON.parse(form.getAttribute("data-columns") || "[]"); } catch (e) { columns = []; }
      try { fieldsMeta = JSON.parse(form.getAttribute("data-modal-fields") || "[]"); } catch (e) { fieldsMeta = []; }
      try { actionsMeta = JSON.parse(form.getAttribute("data-actions") || "[]"); } catch (e) { actionsMeta = []; }
      var statusKey = form.getAttribute("data-status-key") || "status";
      var tbody = block.querySelector("tbody");
      if (tbody) {
        var tr = document.createElement("tr");
        tr.setAttribute("data-row", "");
        for (var i = 0; i < columns.length; i++) {
          var col = columns[i];
          var td = document.createElement("td");
          var val = state.fields[col.key];
          if (val === undefined) {
            for (var fm = 0; fm < fieldsMeta.length; fm++) {
              var fname = String(fieldsMeta[fm].name || "");
              var flabel = String(fieldsMeta[fm].label || "").toLowerCase();
              if (fname === col.key || (flabel && flabel === String(col.label || "").toLowerCase())) {
                val = state.fields[fname];
                break;
              }
            }
          }
          val = val === undefined || val === null ? "" : String(val);
          if (col.type === "badge" || col.key === statusKey) {
            var badge = document.createElement("span");
            badge.className = "fr-badge fr-badge-" + statusToneJs(val || "Pending");
            badge.setAttribute("data-status-cell", col.key);
            badge.textContent = val || "Pending";
            td.setAttribute("data-cell", col.key);
            td.appendChild(badge);
          } else if (col.type === "avatar") {
            var person = document.createElement("span");
            person.className = "fr-person";
            var av = document.createElement("span");
            av.className = "fr-avatar";
            var parts = val.trim().split(/\s+/).filter(Boolean);
            av.textContent = (parts[0] ? parts[0].charAt(0) : "?") + (parts[1] ? parts[1].charAt(0) : "");
            var pname = document.createElement("span");
            pname.textContent = val || "—";
            person.appendChild(av); person.appendChild(pname); td.appendChild(person);
          } else {
            td.textContent = val || "—";
            if (col.type === "money") td.className = "fr-num";
          }
          tr.appendChild(td);
        }
        if (actionsMeta.length > 0) {
          var actionTd = document.createElement("td");
          actionTd.className = "fr-cell-actions";
          for (var am = 0; am < actionsMeta.length; am++) {
            var act = actionsMeta[am];
            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = "fr-row-btn tone-" + (act.tone || "neutral");
            btn.setAttribute("data-row-action", "");
            btn.setAttribute("data-set-status", act.setStatus || act.label || "Updated");
            btn.setAttribute("data-status-key", statusKey);
            btn.setAttribute("data-label", act.label || "Action");
            btn.textContent = act.label || "Action";
            actionTd.appendChild(btn);
          }
          tr.appendChild(actionTd);
        }
        tbody.insertBefore(tr, tbody.firstChild);
      }
      var backdrop = form.closest(".fr-modal-backdrop");
      if (backdrop) backdrop.setAttribute("hidden", "");
      form.reset();
      filterTable(block);
      notify("Record added");
    } else if (form.classList.contains("fr-form")) {
      event.preventDefault();
      if (!validateForm(form)) return;
      readForm(form);
      syncComputed();
      syncBindings();
      var successView = form.getAttribute("data-success-view");
      if (successView) {
        showView(successView);
        notify("Saved");
        return;
      }
      form.setAttribute("hidden", "");
      var inline = form.parentElement ? form.parentElement.querySelector("[data-success-inline]") : null;
      if (inline) inline.removeAttribute("hidden");
      notify("Submitted successfully");
    }
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      var openBackdrops = document.querySelectorAll(".fr-modal-backdrop:not([hidden])");
      for (var i = 0; i < openBackdrops.length; i++) openBackdrops[i].setAttribute("hidden", "");
      var side = document.querySelector("[data-sidebar]");
      if (side) side.classList.remove("is-open");
    }
  });
  showInitial();
})();
`
