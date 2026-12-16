// Lightweight browser-side sanitiser used while streaming partial HTML into the preview iframe.
// The server always re-sanitises with sanitize-html + css-tree before anything is stored.

const BLOCKED_TAGS = new Set([
  "script",
  "iframe",
  "object",
  "embed",
  "link",
  "meta",
  "base",
  "style",
  "noscript",
  "template",
  "frame",
  "frameset",
  "applet",
])

function cleanElement(el: Element) {
  const tag = el.tagName.toLowerCase()
  if (BLOCKED_TAGS.has(tag)) {
    el.remove()
    return
  }
  const attrs = Array.from(el.attributes)
  for (const attr of attrs) {
    const name = attr.name.toLowerCase()
    const value = attr.value
    if (name.startsWith("on")) {
      el.removeAttribute(attr.name)
      continue
    }
    if (name === "style" && /expression\s*\(|url\s*\(\s*['"]?(?!data:|#)|javascript:/i.test(value)) {
      el.removeAttribute(attr.name)
      continue
    }
    if ((name === "src" || name === "href") && !/^(#|data:)/i.test(value.trim())) {
      el.removeAttribute(attr.name)
    }
    if (name.startsWith("data-") || name.startsWith("aria-") || name === "class" || name === "id" || name === "role") {
      continue
    }
  }
  for (const child of Array.from(el.children)) {
    cleanElement(child)
  }
}

export function sanitizeClientCss(css: string): string {
  let out = css
  // Drop style blocks/markdown artefacts and external urls.
  out = out.replace(/@import[^;]+;/gi, "")
  out = out.replace(/@font-face\s*{[^}]*}/gi, "")
  out = out.replace(/expression\s*\(/gi, "")
  out = out.replace(/url\s*\(\s*(['"]?)(?!data:|#)([^)]+?)\1\s*\)/gi, "none")
  out = out.replace(/javascript:/gi, "")
  out = out.replace(/<\/?style[^>]*>/gi, "")
  return out
}

/** Split a partial streamed fragment into style CSS + body markup safely. */
export function preparePartialForPreview(raw: string): { html: string; css: string } {
  const styleParts: string[] = []
  let working = raw.replace(/<style\b[^>]*>([\s\S]*?)(?:<\/style>|$)/gi, (_m, css: string) => {
    styleParts.push(css)
    return ""
  })

  // Strip markdown fences if the model still starts with them.
  working = working.replace(/^```[a-z]*\s*/i, "").replace(/```\s*$/i, "")

  let html = ""
  try {
    const doc = new DOMParser().parseFromString(`<body>${working}</body>`, "text/html")
    cleanElement(doc.body)
    html = doc.body.innerHTML
  } catch {
    html = ""
  }

  styleParts.push(working.match(/<style\b[^>]*>[\s\S]*$/i)?.[0] ?? "")
  return {
    html,
    css: sanitizeClientCss(styleParts.join("\n")),
  }
}
