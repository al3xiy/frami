// Pure string-based section scanner: preserves every byte outside the edited section.

export type SectionInfo = {
  id: string
  start: number
  end: number
  html: string
}

const SECTION_TAG = /<section\b[^>]*>|<\/section\s*>/gi

function getSectionId(openTag: string): string | null {
  const match = openTag.match(/\bdata-section\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i)
  if (!match) return null
  const id = (match[1] ?? match[2] ?? match[3] ?? "").trim()
  return id || null
}

export function scanSections(html: string): SectionInfo[] {
  const results: SectionInfo[] = []
  const tagRegex = new RegExp(SECTION_TAG.source, "gi")
  let depth = 0
  let currentStart = -1
  let currentOpenTag = ""
  let match: RegExpExecArray | null

  while ((match = tagRegex.exec(html))) {
    const tag = match[0]
    const isClose = /^<\//.test(tag)
    if (!isClose) {
      if (depth === 0) {
        currentStart = match.index
        currentOpenTag = tag
      }
      depth++
    } else if (depth > 0) {
      depth--
      if (depth === 0 && currentStart >= 0) {
        const end = match.index + tag.length
        const id = getSectionId(currentOpenTag)
        if (id) {
          results.push({
            id,
            start: currentStart,
            end,
            html: html.slice(currentStart, end),
          })
        }
        currentStart = -1
        currentOpenTag = ""
      }
    }
  }
  return results
}

export function extractSectionIds(html: string): string[] {
  return scanSections(html).map((s) => s.id)
}

export function hasSections(html: string): boolean {
  return scanSections(html).length > 0
}

export function getSection(html: string, id: string): SectionInfo | null {
  return scanSections(html).find((s) => s.id === id) ?? null
}

export function replaceSection(html: string, id: string, replacementHtml: string): { html: string; replaced: boolean } {
  const section = getSection(html, id)
  if (!section) return { html, replaced: false }
  const before = html.slice(0, section.start)
  const after = html.slice(section.end)
  return { html: before + replacementHtml + after, replaced: true }
}

export function removeSection(html: string, id: string): { html: string; removed: boolean } {
  const section = getSection(html, id)
  if (!section) return { html, removed: false }
  return { html: html.slice(0, section.start) + html.slice(section.end), removed: true }
}

export function moveSection(html: string, id: string, direction: -1 | 1): { html: string; moved: boolean } {
  const sections = scanSections(html)
  const index = sections.findIndex((s) => s.id === id)
  if (index < 0) return { html, moved: false }
  const swapIndex = index + direction
  if (swapIndex < 0 || swapIndex >= sections.length) return { html, moved: false }
  const a = sections[index]
  const b = sections[swapIndex]
  if (a.start > b.start) {
    // moving up
    const out = html.slice(0, b.start) + a.html + html.slice(b.end, a.start) + b.html + html.slice(a.end)
    return { html: out, moved: true }
  }
  const out = html.slice(0, a.start) + b.html + html.slice(a.end, b.start) + a.html + html.slice(b.end)
  return { html: out, moved: true }
}

export function sectionLabel(sectionHtml: string): string {
  const heading = sectionHtml.match(/<h[1-4]\b[^>]*>([\s\S]*?)<\/h[1-4]>/i)
  if (heading) {
    const text = heading[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
    if (text) return text.slice(0, 60)
  }
  return ""
}

export function extractLinks(html: string): string[] {
  const slugs = new Set<string>()
  const regex = /\bdata-link\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/gi
  let match: RegExpExecArray | null
  while ((match = regex.exec(html))) {
    const slug = (match[1] ?? match[2] ?? match[3] ?? "").trim()
    if (slug) slugs.add(slug)
  }
  return [...slugs]
}

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
  return base || "screen"
}
