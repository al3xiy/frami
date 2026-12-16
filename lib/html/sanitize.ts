import sanitizeHtml from "sanitize-html"
import * as csstree from "css-tree"

const ALLOWED_TAGS = [
  "section",
  "header",
  "footer",
  "main",
  "article",
  "aside",
  "nav",
  "div",
  "span",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "a",
  "strong",
  "b",
  "em",
  "i",
  "small",
  "mark",
  "code",
  "pre",
  "blockquote",
  "cite",
  "figure",
  "figcaption",
  "ul",
  "ol",
  "li",
  "dl",
  "dt",
  "dd",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "th",
  "td",
  "caption",
  "hr",
  "br",
  "img",
  "picture",
  "source",
  "form",
  "label",
  "input",
  "textarea",
  "select",
  "option",
  "optgroup",
  "button",
  "fieldset",
  "legend",
  "details",
  "summary",
  "dialog",
  "progress",
  "meter",
  "time",
  "abbr",
  "del",
  "ins",
  "sub",
  "sup",
  "svg",
  "g",
  "path",
  "circle",
  "ellipse",
  "rect",
  "line",
  "polyline",
  "polygon",
  "text",
  "tspan",
  "defs",
  "lineargradient",
  "radialgradient",
  "stop",
  "clippath",
]

const SAFE_STYLE_PROPS: Record<string, RegExp[]> = {
  color: [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/i, /^hsla?\([\d\s.,%]+\)$/i, /^var\(--[a-z0-9-]+\)$/i],
  "background-color": [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/i, /^hsla?\([\d\s.,%]+\)$/i, /^var\(--[a-z0-9-]+\)$/i, /^transparent$/i],
  "text-align": [/^(left|right|center|justify|start|end)$/i],
  "font-weight": [/^(100|200|300|400|500|600|700|800|900|normal|bold|lighter|bolder)$/i, /^var\(--[a-z0-9-]+\)$/i],
  "font-style": [/^(normal|italic|oblique)$/i],
  "font-size": [/^[\d.]+(px|rem|em|%|vw|clamp\([^;{}]*\))$/i, /^var\(--[a-z0-9-]+\)$/i],
  "letter-spacing": [/^-?[\d.]+(px|em|rem)$/i, /^normal$/i],
  "line-height": [/^[\d.]+$/, /^[\d.]+(px|rem|em|%)$/i],
  "max-width": [/^[\d.]+(px|rem|em|%|vw|ch)$/i, /^none$/i, /^var\(--[a-z0-9-]+\)$/i],
  width: [/^[\d.]+(px|rem|em|%|vw|ch)$/i, /^auto$/i, /^100%$/],
  height: [/^[\d.]+(px|rem|em|%|vh|vw)$/i, /^auto$/i],
  gap: [/^[\d.\s]+(px|rem|em|%)*$/i, /^var\(--[a-z0-9-]+\)$/i],
  margin: [/^-?[\d.\s]+(px|rem|em|%)*$/i, /^0$/, /^auto$/i],
  "margin-top": [/^-?[\d.]+(px|rem|em|%)$/i, /^0$/, /^auto$/i],
  "margin-bottom": [/^-?[\d.]+(px|rem|em|%)$/i, /^0$/, /^auto$/i],
  "margin-left": [/^-?[\d.]+(px|rem|em|%)$/i, /^0$/, /^auto$/i],
  "margin-right": [/^-?[\d.]+(px|rem|em|%)$/i, /^0$/, /^auto$/i],
  padding: [/^[\d.\s]+(px|rem|em|%)*$/i, /^0$/],
  "padding-top": [/^[\d.]+(px|rem|em|%)$/i, /^0$/],
  "padding-bottom": [/^[\d.]+(px|rem|em|%)$/i, /^0$/],
  "padding-left": [/^[\d.]+(px|rem|em|%)$/i, /^0$/],
  "padding-right": [/^[\d.]+(px|rem|em|%)$/i, /^0$/],
  "border-radius": [/^[\d.\s/]+(px|rem|em|%)*$/i, /^var\(--[a-z0-9-]+\)$/i],
  opacity: [/^[\d.]+$/],
  display: [/^(block|inline|inline-block|flex|inline-flex|grid|inline-grid|contents|none)$/i],
  position: [/^(relative|absolute|sticky|static|fixed)$/i],
}

const JS_BLOCKLIST: RegExp[] = [
  /\bfetch\s*\(/i,
  /\bXMLHttpRequest\b/i,
  /\bWebSocket\b/i,
  /\bEventSource\b/i,
  /\bsendBeacon\b/i,
  /\bimport\s*\(/i,
  /\beval\s*\(/i,
  /\bnew\s+Function\b/i,
  /\bdocument\.cookie\b/i,
  /\bwindow\.top\b/i,
  /\bwindow\.parent\b/i,
  /\bwindow\.opener\b/i,
  /\bwindow\.open\s*\(/i,
  /\blocalStorage\b/i,
  /\bsessionStorage\b/i,
  /\balert\s*\(/i,
  /\bconfirm\s*\(/i,
  /\bprompt\s*\(/i,
  /\blocation\s*(?:\.href)?\s*=(?!=)/i,
  /\bhistory\.(?:pushState|replaceState)\b/i,
]

/**
 * Keep inline vanilla JS for interactive artifacts, but reject scripts that
 * reach the network, execute dynamic code, touch browser storage/dialogs or
 * try to escape the sandbox. Generated artifacts use plain DOM + in-memory state.
 */
export function sanitizeInlineJs(code: string): string {
  if (!code || !code.trim()) return ""
  const input = code.slice(0, 90_000)
  for (const pattern of JS_BLOCKLIST) {
    if (pattern.test(input)) return ""
  }
  return input.replace(/<\/script/gi, "<\\/script").trim()
}

export type SanitizeOptions = {
  allowedTags?: string[]
}

export function sanitizeScreenHtml(html: string): string {
  if (!html) return ""
  const scripts: string[] = []
  const withoutScripts = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (_match, attrs: string, code: string) => {
    // External scripts are never allowed; inline scripts are filtered by sanitizeInlineJs.
    if (/\bsrc\s*=/i.test(attrs)) return ""
    const safe = sanitizeInlineJs(String(code))
    if (safe) scripts.push(safe)
    return ""
  })
  const strippedHtml = withoutScripts.replace(/<\/?script\b[^>]*>/gi, "")
  const cleaned = sanitizeHtml(strippedHtml, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      "*": [
        "class",
        "id",
        "role",
        "title",
        "tabindex",
        "hidden",
        "lang",
        "dir",
        "style",
        "data-*",
        "aria-*",
      ],
      a: ["name", "href"],
      img: ["src", "alt", "width", "height", "loading"],
      source: ["src", "type"],
      input: ["type", "name", "placeholder", "disabled", "checked", "readonly", "value", "min", "max", "step", "inputmode", "required", "autocomplete", "minlength", "maxlength", "pattern"],
      textarea: ["name", "placeholder", "disabled", "readonly", "rows", "cols", "required", "minlength", "maxlength"],
      select: ["name", "disabled", "multiple", "required"],
      option: ["value", "selected", "disabled"],
      button: ["type", "disabled", "name", "value"],
      form: ["novalidate"],
      label: ["for"],
      details: ["open"],
      progress: ["value", "max"],
      meter: ["value", "min", "max", "low", "high", "optimum"],
      time: ["datetime"],
      dialog: ["open"],
      svg: ["viewBox", "viewbox", "width", "height", "fill", "stroke", "stroke-width", "xmlns", "aria-hidden", "focusable"],
      path: ["d", "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "opacity", "fill-rule", "clip-rule"],
      circle: ["cx", "cy", "r", "fill", "stroke", "stroke-width", "opacity"],
      ellipse: ["cx", "cy", "rx", "ry", "fill", "stroke", "stroke-width", "opacity"],
      rect: ["x", "y", "width", "height", "rx", "ry", "fill", "stroke", "stroke-width", "opacity"],
      line: ["x1", "y1", "x2", "y2", "stroke", "stroke-width", "stroke-linecap", "opacity"],
      polyline: ["points", "fill", "stroke", "stroke-width", "opacity"],
      polygon: ["points", "fill", "stroke", "stroke-width", "opacity"],
      g: ["fill", "stroke", "stroke-width", "opacity", "transform", "clip-path"],
      text: ["x", "y", "dx", "dy", "text-anchor", "fill", "font-size", "font-weight", "font-family", "letter-spacing"],
      tspan: ["x", "y", "dx", "dy", "fill"],
      defs: [],
      lineargradient: ["id", "x1", "y1", "x2", "y2", "gradientunits"],
      radialgradient: ["id", "cx", "cy", "r", "fx", "fy", "gradientunits"],
      stop: ["offset", "stop-color", "stop-opacity"],
      clippath: ["id"],
    },
    allowedStyles: {
      "*": SAFE_STYLE_PROPS,
    },
    allowedSchemes: ["data"],
    allowedSchemesByTag: { img: ["data"], source: ["data"] },
    allowProtocolRelative: false,
    disallowedTagsMode: "discard",
    transformTags: {
      "*": (tagName, attribs) => {
        const next = { ...attribs }
        for (const boolAttr of ["hidden", "open", "novalidate", "disabled", "checked", "selected", "readonly", "required", "multiple"]) {
          if (boolAttr in next) next[boolAttr] = boolAttr
        }
        return { tagName, attribs: next }
      },
      form: (tagName, attribs) => {
        const next = { ...attribs }
        delete next.action
        delete next.method
        return { tagName, attribs: next }
      },
      a: (tagName, attribs) => {
        const next = { ...attribs }
        // Mockup links use data-link; allow only in-page fragment hrefs.
        if (next.href && !/^#[A-Za-z0-9_-]*$/.test(next.href)) {
          delete next.href
        }
        return { tagName, attribs: next }
      },
    },
  })

  // Second pass as belt-and-braces: strip event handlers and javascript: URLs anywhere.
  const sanitized = cleaned
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, "")
  const scriptTags = scripts.map((js) => `<script>${js}</script>`).join("\n")
  return scriptTags ? `${sanitized}\n${scriptTags}` : sanitized
}

const ALLOWED_ATRULES = new Set(["media", "keyframes", "supports"])

function isSafeCssUrl(rawUrl: string) {
  const url = rawUrl.trim().toLowerCase()
  return url.startsWith("data:") || url.startsWith("#")
}

function isUnsafeDeclarationValue(value: string) {
  const lower = value.toLowerCase()
  if (lower.includes("expression(") || lower.includes("behavior:") || lower.includes("javascript:")) {
    return true
  }
  if (lower.includes("-moz-binding")) return true
  const urlRegex = /url\s*\(\s*(['"]?)([^)]+?)\1\s*\)/gi
  let match: RegExpExecArray | null
  while ((match = urlRegex.exec(value))) {
    if (!isSafeCssUrl(match[2])) return true
  }
  if (lower.includes("@import")) return true
  return false
}

export function sanitizeScreenCss(css: string): string {
  if (!css || !css.trim()) return ""
  const input = css.slice(0, 200_000)
  let parseErrors = 0
  let ast: csstree.CssNode
  try {
    ast = csstree.parse(input, {
      positions: false,
      onParseError: () => {
        parseErrors++
      },
    })
  } catch {
    return ""
  }

  csstree.walk(ast, {
    enter(node: csstree.CssNode, item: csstree.ListItem<csstree.CssNode> | undefined, list: csstree.List<csstree.CssNode> | undefined) {
      if (node.type === "Raw" && list && item) {
        list.remove(item)
        return
      }
      if (node.type === "Rule" && node.prelude && node.prelude.type === "Raw") {
        if (list && item) list.remove(item)
        return
      }
      if (node.type === "Atrule") {
        const name = node.name.toLowerCase()
        if (!ALLOWED_ATRULES.has(name)) {
          if (list && item) list.remove(item)
          return
        }
        if (name === "import" || name === "font-face" || name === "charset" || name === "namespace") {
          if (list && item) list.remove(item)
          return
        }
      }
      if (node.type === "Declaration") {
        const value = csstree.generate(node.value)
        const prop = node.property.toLowerCase()
        if (
          prop.startsWith("-moz-") ||
          prop === "behavior" ||
          prop === "-ms-behavior" ||
          prop === "src" ||
          isUnsafeDeclarationValue(value)
        ) {
          if (list && item) list.remove(item)
          return
        }
        // Any Url node inside the value must be data: or #fragment.
        let badUrl = false
        csstree.walk(node.value, {
          enter(child: csstree.CssNode) {
            if (child.type === "Url") {
              if (!isSafeCssUrl(child.value)) badUrl = true
            }
          },
        })
        if (badUrl && list && item) list.remove(item)
      }
    },
  })

  // If the whole stylesheet was unparsable garbage, csstree leaves only removed Raw nodes.
  if (parseErrors > 0) {
    // We already dropped Raw nodes; still regenerate what remains cleanly.
  }

  const out = csstree.generate(ast)
  // Final guard against obfuscated url() or @import sneaking through.
  if (/@import/i.test(out) || /expression\s*\(/i.test(out) || /javascript:/i.test(out)) {
    return ""
  }
  const externalUrl = /url\s*\(\s*(['"]?)(?!data:|#)([^)]+?)\1\s*\)/i
  if (externalUrl.test(out)) {
    return ""
  }
  return out.trim()
}

export function extractStyleBlocks(raw: string): { html: string; css: string } {
  const styleParts: string[] = []
  const html = raw.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_m, css: string) => {
    styleParts.push(css)
    return ""
  })
  return { html: html.trim(), css: styleParts.join("\n").trim() }
}

/** Remove markdown fences or leading prose a model may wrap around the fragment. */
export function extractFragment(raw: string): string {
  let text = raw.trim()
  // Reasoning models may emit <think>...</think> blocks before the actual fragment.
  text = text.replace(/<think\b[^>]*>[\s\S]*?<\/think>/gi, "").trim()
  const fence = text.match(/```(?:html|css)?\s*([\s\S]*?)```/i)
  if (fence) {
    text = fence[1].trim()
  }
  const firstTag = text.search(/<(style|section|header|main|div|nav|footer)\b/i)
  if (firstTag > 0) {
    text = text.slice(firstTag)
  }
  return text.trim()
}

function normalizeArtifactBody(html: string): string {
  // Keep head scripts (they are moved to the end by sanitizeScreenHtml), drop other head metadata.
  let working = html.replace(/<head\b[^>]*>([\s\S]*?)<\/head>/gi, (_match, inner: string) => {
    const scripts = inner.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi)
    return scripts ? scripts.join("\n") : ""
  })
  working = working
    .replace(/<\/?html\b[^>]*>/gi, "")
    .replace(/<\/?body\b[^>]*>/gi, "")
    .replace(/<!doctype[^>]*>/gi, "")
  return working.trim()
}

export function splitAndSanitize(raw: string): { html: string; css: string } {
  const fragment = extractFragment(raw)
  const { html, css } = extractStyleBlocks(fragment)
  return {
    html: sanitizeScreenHtml(normalizeArtifactBody(html)),
    css: sanitizeScreenCss(css),
  }
}

export function sanitizeFullScreen(raw: string): { html: string; css: string } {
  const fragment = extractFragment(raw)
  const { html, css } = extractStyleBlocks(fragment)
  return {
    html: sanitizeScreenHtml(normalizeArtifactBody(html)),
    css: sanitizeScreenCss(css),
  }
}
