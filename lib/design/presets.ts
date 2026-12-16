import type { DesignSystem } from "./schema"
import { designSystemSchema } from "./schema"

export type DesignPreset = {
  id: string
  name: string
  description: string
  designSystem: DesignSystem
}

export const PRESETS: DesignPreset[] = [
  {
    id: "charcoal-sand",
    name: "Charcoal & Sand",
    description: "Calm editorial warmth with one electric blue accent.",
    designSystem: {
      preset: "charcoal-sand",
      colors: {
        bg: "#FAF7F2",
        surface: "#FDFBF8",
        text: "#1B1B1E",
        muted: "#6B665C",
        border: "#D9CDB6",
        primary: "#2B4BFF",
        accent: "#F3EEE5",
      },
      fonts: { heading: "Cormorant Garamond", body: "Jost" },
      radius: 10,
      density: "comfortable",
      tone: "Editorial, calm, confident. Generous whitespace and thin display type.",
    },
  },
  {
    id: "midnight-electric",
    name: "Midnight Electric",
    description: "Deep charcoal surfaces with bright electric highlights.",
    designSystem: {
      preset: "midnight-electric",
      colors: {
        bg: "#101114",
        surface: "#1B1B1E",
        text: "#F3EEE5",
        muted: "#A39D8F",
        border: "#34343A",
        primary: "#5B76FF",
        accent: "#26262A",
      },
      fonts: { heading: "Cormorant Garamond", body: "Jost" },
      radius: 12,
      density: "airy",
      tone: "Premium, nocturnal, focused. Dark surfaces with luminous accents.",
    },
  },
  {
    id: "warm-terracotta",
    name: "Warm Terracotta",
    description: "Earthy hospitality palette with soft serif headings.",
    designSystem: {
      preset: "warm-terracotta",
      colors: {
        bg: "#FBF4EC",
        surface: "#FFFDF9",
        text: "#2C1E16",
        muted: "#7B6456",
        border: "#E7D5C3",
        primary: "#C4532C",
        accent: "#F3E3D3",
      },
      fonts: { heading: "Playfair Display", body: "DM Sans" },
      radius: 14,
      density: "comfortable",
      tone: "Warm, artisanal, inviting. Rich earthy accents and soft surfaces.",
    },
  },
  {
    id: "ocean-calm",
    name: "Ocean Calm",
    description: "Cool, trustworthy fintech look with crisp geometry.",
    designSystem: {
      preset: "ocean-calm",
      colors: {
        bg: "#F4F8FA",
        surface: "#FFFFFF",
        text: "#10232E",
        muted: "#5C7280",
        border: "#D3E1E8",
        primary: "#0B7A94",
        accent: "#E4F0F4",
      },
      fonts: { heading: "Fraunces", body: "Inter" },
      radius: 8,
      density: "comfortable",
      tone: "Precise, trustworthy, modern. Clean structure with cool teal accents.",
    },
  },
  {
    id: "forest-ledger",
    name: "Forest Ledger",
    description: "Grounded, natural palette for sustainability and logistics.",
    designSystem: {
      preset: "forest-ledger",
      colors: {
        bg: "#F5F7F2",
        surface: "#FCFDF9",
        text: "#1A241C",
        muted: "#5E6B5F",
        border: "#D3DCCF",
        primary: "#2F6B4F",
        accent: "#E6EEE4",
      },
      fonts: { heading: "Libre Baskerville", body: "Work Sans" },
      radius: 10,
      density: "comfortable",
      tone: "Grounded, honest, natural. Quiet greens and structured information.",
    },
  },
  {
    id: "mono-editorial",
    name: "Mono Editorial",
    description: "High-contrast black and white for bold portfolios and media.",
    designSystem: {
      preset: "mono-editorial",
      colors: {
        bg: "#FFFFFF",
        surface: "#FAFAFA",
        text: "#0D0D0D",
        muted: "#666666",
        border: "#DEDEDE",
        primary: "#0D0D0D",
        accent: "#F1F1F1",
      },
      fonts: { heading: "Bodoni Moda", body: "Archivo" },
      radius: 4,
      density: "airy",
      tone: "Bold, graphic, fashion-forward. Strong contrast and dramatic type.",
    },
  },
]

export const DEFAULT_DESIGN_SYSTEM = PRESETS[0].designSystem

export function getPreset(id: string | undefined) {
  return PRESETS.find((p) => p.id === id) ?? PRESETS[0]
}

export function parseDesignSystem(value: unknown): DesignSystem {
  const parsed = designSystemSchema.safeParse(value)
  return parsed.success ? parsed.data : DEFAULT_DESIGN_SYSTEM
}

function fontStack(family: string, fallback: string) {
  const clean = family.replace(/["'\\;{}]/g, "").trim()
  return `"${clean}", ${fallback}`
}

export function designSystemToCss(ds: DesignSystem): string {
  const densitySection =
    ds.density === "compact" ? "clamp(40px, 5vw, 64px)" : ds.density === "airy" ? "clamp(96px, 11vw, 160px)" : "clamp(64px, 8vw, 112px)"
  const densityGap = ds.density === "compact" ? "12px" : ds.density === "airy" ? "28px" : "20px"
  const c = ds.colors
  return `:root {
  --bg: ${c.bg};
  --surface: ${c.surface};
  --text: ${c.text};
  --muted: ${c.muted};
  --border: ${c.border};
  --primary: ${c.primary};
  --accent: ${c.accent};
  --color-bg: ${c.bg};
  --color-surface: ${c.surface};
  --color-text: ${c.text};
  --color-muted: ${c.muted};
  --color-border: ${c.border};
  --color-primary: ${c.primary};
  --color-accent: ${c.accent};
  --radius: ${ds.radius}px;
  --font-heading: ${fontStack(ds.fonts.heading, "Georgia, serif")};
  --font-body: ${fontStack(ds.fonts.body, "system-ui, sans-serif")};
  --density-section: ${densitySection};
  --density-gap: ${densityGap};
}`
}

export function googleFontsHref(ds: DesignSystem): string {
  const families = [ds.fonts.heading, ds.fonts.body]
    .map((f) => f.replace(/[^a-zA-Z0-9 ]/g, "").trim())
    .filter(Boolean)
    .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}:wght@300;400;500;600`)
  return `https://fonts.googleapis.com/css2?${[...new Set(families)].join("&")}&display=swap`
}
