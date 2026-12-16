import { load } from "cheerio"
import { strToU8, zipSync } from "fflate"
import { designSystemToCss, googleFontsHref, parseDesignSystem } from "@/lib/design/presets"
import { sanitizeScreenCss, sanitizeScreenHtml } from "@/lib/html/sanitize"
import { KIT_CSS } from "@/lib/preview/kit.css"

export type ExportScreen = {
  id: string
  name: string
  slug: string
  html: string
  css: string
  device: string
}

export type ExportProject = {
  name: string
  description: string | null
  designSystem: unknown
  fidelity: string
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
}

/** Turn [data-link="slug"] into real relative links between exported .html files. */
export function rewriteLinksForExport(html: string, knownSlugs: Set<string>): string {
  const $ = load(html, null, false)
  $("[data-link]").each((_i, el) => {
    const node = $(el)
    const slug = (node.attr("data-link") || "").trim()
    if (!slug || !knownSlugs.has(slug)) return
    const target = `${slug}.html`
    const tag = el.tagName?.toLowerCase()
    if (tag === "a") {
      node.attr("href", target)
      return
    }
    if (node.children("a[data-link]").length === 0) {
      node.wrapInner(`<a href="${target}" style="color:inherit;text-decoration:none"></a>`)
    }
  })
  return $.html()
}

/**
 * Build a PURE, standalone HTML file for one mockup artifact:
 * - full <!doctype html> document
 * - all CSS inline (design tokens + Mockup Kit + screen CSS)
 * - no external CSS/JS files, no build step, opens directly in a real browser
 */
export function buildStandaloneScreenHtml(
  project: ExportProject,
  screen: ExportScreen,
  options?: { knownSlugs?: Set<string> }
): string {
  const ds = parseDesignSystem(project.designSystem)
  let html = sanitizeScreenHtml(screen.html)
  if (options?.knownSlugs) {
    html = rewriteLinksForExport(html, options.knownSlugs)
  }
  const css = sanitizeScreenCss(screen.css)
  const inlineStyles = `${designSystemToCss(ds)}\n${KIT_CSS}\n${css}`
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(screen.name)} — ${escapeHtml(project.name)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="${googleFontsHref(ds)}" />
<style>${inlineStyles}</style>
</head>
<body data-fidelity="${escapeHtml(project.fidelity)}">
${html}
</body>
</html>`
}

export function buildIndexHtml(project: ExportProject, screens: ExportScreen[]): string {
  const ds = parseDesignSystem(project.designSystem)
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(project.name)} — HTML files</title>
<link rel="stylesheet" href="${googleFontsHref(ds)}" />
<style>${designSystemToCss(ds)}
${KIT_CSS}
.export-index { max-width: 860px; margin: 0 auto; padding: 56px 20px; }
.export-list { list-style: none; padding: 0; margin: 32px 0 0; display: grid; gap: 14px; }
.export-list a { display: flex; justify-content: space-between; gap: 16px; padding: 20px 24px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); color: var(--text); text-decoration: none; }
.export-list a:hover { border-color: var(--primary); }
</style>
</head>
<body data-fidelity="hifi">
<main class="export-index">
  <span class="mk-overline">${escapeHtml(project.name)}</span>
  <h1 style="font-size: clamp(2.2rem, 5vw, 3.4rem); margin-top: 8px">${escapeHtml(project.name)} HTML files</h1>
  ${project.description ? `<p>${escapeHtml(project.description)}</p>` : ""}
  <ul class="export-list">
    ${screens
      .map(
        (s) =>
          `<li><a href="${s.slug}.html"><strong>${escapeHtml(s.name)}</strong><span class="mk-muted">${escapeHtml(s.slug)}.html</span></a></li>`
      )
      .join("\n    ")}
  </ul>
</main>
</body>
</html>`
}

/**
 * Bundle pure standalone .html files (+ index.html). Every file is self-contained
 * with inline CSS so any single downloaded file opens directly in a browser.
 */
export function buildExportZip(project: ExportProject, screens: ExportScreen[]): Uint8Array {
  const knownSlugs = new Set(screens.map((s) => s.slug))
  const files: Record<string, Uint8Array> = {}

  files["index.html"] = strToU8(buildIndexHtml(project, screens))

  for (const screen of screens) {
    files[`${screen.slug}.html`] = strToU8(
      buildStandaloneScreenHtml(project, screen, { knownSlugs })
    )
  }

  return zipSync(files, { level: 6 })
}
