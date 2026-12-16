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

export function buildStandaloneScreenHtml(
  project: ExportProject,
  screen: ExportScreen,
  options?: { inlineShared?: boolean }
): string {
  const ds = parseDesignSystem(project.designSystem)
  const html = sanitizeScreenHtml(screen.html)
  const css = sanitizeScreenCss(screen.css)
  const inlineShared = options?.inlineShared ?? true
  const headStyles = inlineShared
    ? `<style>${designSystemToCss(ds)}\n${KIT_CSS}\n${css}</style>`
    : `<link rel="stylesheet" href="styles.css" />\n<style>${css}</style>`
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(screen.name)} — ${escapeHtml(project.name)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="${googleFontsHref(ds)}" />
${headStyles}
</head>
<body data-fidelity="${escapeHtml(project.fidelity)}">
${html}
</body>
</html>`
}

export function buildExportZip(project: ExportProject, screens: ExportScreen[]): Uint8Array {
  const ds = parseDesignSystem(project.designSystem)
  const knownSlugs = new Set(screens.map((s) => s.slug))
  const files: Record<string, Uint8Array> = {}

  files["styles.css"] = strToU8(`${designSystemToCss(ds)}\n${KIT_CSS}`)
  files["index.html"] = strToU8(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(project.name)} — Screens</title>
<link rel="stylesheet" href="${googleFontsHref(ds)}" />
<link rel="stylesheet" href="styles.css" />
<style>
  body { padding: 56px 20px; }
  .export-index { max-width: 860px; margin: 0 auto; }
  .export-list { list-style: none; padding: 0; margin: 32px 0 0; display: grid; gap: 14px; }
  .export-list a { display: flex; justify-content: space-between; gap: 16px; padding: 20px 24px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); color: var(--text); text-decoration: none; }
  .export-list a:hover { border-color: var(--primary); }
</style>
</head>
<body data-fidelity="hifi">
<main class="export-index">
  <span class="mk-overline">${escapeHtml(project.name)}</span>
  <h1 style="font-size: clamp(2.2rem, 5vw, 3.4rem); margin-top: 8px">${escapeHtml(project.name)} screens</h1>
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
</html>`)

  for (const screen of screens) {
    const html = sanitizeScreenHtml(screen.html)
    const css = sanitizeScreenCss(screen.css)
    const linked = rewriteLinksForExport(html, knownSlugs)
    files[`${screen.slug}.html`] = strToU8(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(screen.name)} — ${escapeHtml(project.name)}</title>
<link rel="stylesheet" href="${googleFontsHref(ds)}" />
<link rel="stylesheet" href="styles.css" />
<style>${css}</style>
</head>
<body data-fidelity="${escapeHtml(project.fidelity)}">
${linked}
</body>
</html>`)
  }

  return zipSync(files, { level: 6 })
}
