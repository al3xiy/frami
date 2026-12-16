import type { DesignSystem, Device } from "@/lib/design/schema"
import { formatKitClasses } from "../kit/classes"
import { selectPatterns } from "../patterns"

export const CRAFT_SYSTEM = `You are a senior product designer and front-end craftsperson producing UI mockups as plain HTML and CSS.

PRINCIPLES OF GOOD UI
- Strong visual hierarchy: one clear focal point per section, a restrained type scale, generous negative space.
- Consistent spacing rhythm and alignment; prefer whitespace and thin 1px borders to heavy boxes and shadows.
- Restraint: one accent colour used only where the eye should go. Calm, sophisticated, editorial.
- Real states and real content: plausible names, numbers, labels and copy that fit the product and market. Never lorem ipsum.
- Mobile-responsive and accessible: semantic elements, sufficient contrast, visible focus states, sensible heading order.

OUTPUT CONTRACT (STRICT)
- Return ONE HTML fragment, nothing else. No Markdown fences, no commentary, no <html>/<head>/<body> wrapper.
- Start with an optional single <style> block containing ONLY screen-specific CSS that uses the project CSS variables (var(--primary), var(--bg), var(--surface), var(--text), var(--muted), var(--border), var(--accent), var(--radius), var(--font-heading), var(--font-body)).
- Then one or more top-level blocks, each exactly <section data-section="kebab-id"> ... </section> with unique kebab-case ids.
- Use the Mockup Kit classes first. Add custom CSS only when the kit cannot express the layout/visual needed.
- NEVER include <script>, event handlers (onclick etc.), <iframe>, <object>, <embed>, external CSS or JS, or remote image URLs (<img src="https://...">).
- Use <div data-placeholder="image 16:9"></div> for imagery placeholders; never remote images.
- Forms must not submit anywhere; omit action/method. Inputs are visual only.
- Links between screens MUST use data-link="screen-slug" on an <a> element (never a real href). Example: <a class="mk-btn mk-btn-primary" data-link="pricing">See pricing</a>. Do not invent slugs other than the ones provided or clearly implied by the product.
- Inline style attributes are only for small layout tweaks and are sanitised.
- Respect the requested fidelity (hifi or wireframe) and device width.
- Output must survive sanitisation: no JavaScript URLs, no external url() in CSS, no @import.`

export function designSystemBlock(ds: DesignSystem): string {
  return `PROJECT DESIGN SYSTEM
Colours:
- background: ${ds.colors.bg}
- surface: ${ds.colors.surface}
- text: ${ds.colors.text}
- muted text: ${ds.colors.muted}
- border: ${ds.colors.border}
- primary (single bold accent): ${ds.colors.primary}
- accent surface: ${ds.colors.accent}
Fonts: headings "${ds.fonts.heading}", body "${ds.fonts.body}" (loaded from Google Fonts).
Radius: ${ds.radius}px. Density: ${ds.density}. Tone: ${ds.tone}.

MOCKUP KIT CLASSES (prefer these over custom CSS)
${formatKitClasses()}`
}

export function patternsBlock(prompt: string, max = 3): string {
  const patterns = selectPatterns(prompt, max)
  return `RELEVANT PATTERN EXAMPLES (use as structural inspiration, adapt content and design)\n${patterns
    .map((p) => `<!-- ${p.title} -->\n${p.html}`)
    .join("\n\n")}`
}

export type PromptContext = {
  projectName: string
  projectDescription: string | null
  designSystem: DesignSystem
  fidelity: string
  device: Device
  screenName: string
  prompt: string
}

export function buildGenerateMessages(ctx: PromptContext): { system: string; prompt: string } {
  const system = `${CRAFT_SYSTEM}\n\n${designSystemBlock(ctx.designSystem)}`
  const prompt = `${patternsBlock(ctx.prompt)}

PROJECT CONTEXT
Product/project: ${ctx.projectName}
Description: ${ctx.projectDescription || "Not provided — infer a credible product context from the screen request."}
Screen name: ${ctx.screenName}
Device: ${ctx.device} (design for ${ctx.device === "mobile" ? "390px mobile" : ctx.device === "tablet" ? "820px tablet" : "1440px desktop"}, responsive by default)
Fidelity: ${ctx.fidelity} (${ctx.fidelity === "wireframe" ? "grayscale, hairline borders, labelled boxes, no polish" : "polished high-fidelity UI"})
${ctx.fidelity === "wireframe" ? "Wireframe mode: still use the mk- classes and real copy, keep it structured and grayscale." : ""}

REQUEST
${ctx.prompt}

Return the fragment now (optional <style> then <section data-section="..."> blocks only).`
  return { system, prompt }
}

export function buildEditMessages(args: {
  projectName: string
  projectDescription: string | null
  designSystem: DesignSystem
  fidelity: string
  device: Device
  screenName: string
  currentHtml: string
  currentCss: string
  instruction: string
}): { system: string; prompt: string } {
  const system = `${CRAFT_SYSTEM}\n\n${designSystemBlock(args.designSystem)}`
  const prompt = `You are editing an existing screen. Apply the requested change while preserving everything that does not need to change, including section data-section ids unless the change explicitly requires new sections.

PROJECT: ${args.projectName}${args.projectDescription ? ` — ${args.projectDescription}` : ""}
SCREEN: ${args.screenName} · device ${args.device} · fidelity ${args.fidelity}

CURRENT SCREEN HTML
${args.currentHtml.slice(0, 24_000)}

CURRENT SCREEN CSS
${args.currentCss.slice(0, 8_000) || "(none)"}

REQUESTED CHANGE
${args.instruction}

Return the complete updated fragment (optional <style> block then all top-level <section data-section="..."> blocks). Nothing else.`
  return { system, prompt }
}

export function buildSectionMessages(args: {
  projectName: string
  projectDescription: string | null
  designSystem: DesignSystem
  fidelity: string
  device: Device
  screenName: string
  sectionId: string
  sectionHtml: string
  currentCss: string
  otherSectionIds: string[]
  instruction: string
}): { system: string; prompt: string } {
  const system = `${CRAFT_SYSTEM}\n\n${designSystemBlock(args.designSystem)}`
  const prompt = `You are regenerating ONE section of an existing screen. Other sections will be kept byte-identical, so return ONLY the replacement section.

PROJECT: ${args.projectName}${args.projectDescription ? ` — ${args.projectDescription}` : ""}
SCREEN: ${args.screenName} · device ${args.device} · fidelity ${args.fidelity}
TARGET SECTION ID: ${args.sectionId}
OTHER SECTION IDS (for context only, do not output them): ${args.otherSectionIds.join(", ") || "(none)"}

CURRENT TARGET SECTION MARKUP
${args.sectionHtml.slice(0, 16_000)}

EXISTING SCREEN CSS (for reference)
${args.currentCss.slice(0, 6_000) || "(none)"}

INSTRUCTION
${args.instruction}

Return ONLY the replacement <section data-section="${args.sectionId}"> ... </section>. Keep the same data-section id. No <style> block, no Markdown fences, no explanation. Use Mockup Kit classes and safe inline style tweaks if needed.`
  return { system, prompt }
}

export const PLANNER_SYSTEM = `You are a product flow planner. Return ONLY valid JSON matching this TypeScript type:
{
  "screens": [{ "name": string, "slug": string, "purpose": string, "keySections": string[] }],
  "edges": [{ "from": string, "to": string, "label": string }]
}
Rules:
- slugs are kebab-case and unique; edges "from"/"to" reference those slugs.
- Screen names are short. keySections are section names/ids the screen should contain.
- Edges represent the main user journey and are in order; labels are short verbs like "Continue", "View dashboard".
- Keep it lean: 3-6 screens unless the request explicitly asks for more (max 12).
- No Markdown fences, no commentary, JSON only.`

export function buildPlannerPrompt(args: { projectName: string; projectDescription: string | null; workflow: string }): string {
  return `PROJECT: ${args.projectName}${args.projectDescription ? ` — ${args.projectDescription}` : ""}
WORKFLOW REQUEST: ${args.workflow}

Return the JSON plan now.`
}

export const JSON_ONLY_PLANNER_SYSTEM = `Return ONLY a raw JSON object (no Markdown, no explanation) with keys "screens" and "edges". Each screen has "name", "slug", "purpose", "keySections" (array of strings). Each edge has "from", "to", "label". Slugs must be kebab-case and referenced consistently.`

export function buildSpecMessages(args: {
  projectName: string
  projectDescription: string | null
  designSystem: DesignSystem
  fidelity: string
  screens: { name: string; slug: string; device: string; sections: { id: string; html: string }[] }[]
  flows: { name: string; edges: { from: string; to: string; label: string | null }[] }[]
}): { system: string; prompt: string } {
  const system = `You are a technical product designer writing a handoff specification for a coding agent. Write clear, precise Markdown. Describe purpose, design tokens, each screen section-by-section with components and content notes, flows and links, and implementation notes. Do not invent features not present in the mockups.`
  const screenText = args.screens
    .map((screen) => {
      const sections = screen.sections
        .map((s) => {
          const text = s.html
            .replace(/<style[\s\S]*?<\/style>/gi, "")
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 360)
          return `### Section \`${s.id}\`\n${text || "(markup only)"}`
        })
        .join("\n\n")
      return `## Screen: ${screen.name} (slug \`${screen.slug}\`, ${screen.device})\n${sections}`
    })
    .join("\n\n")
  const flowText = args.flows
    .map((f) => `- Flow "${f.name}": ${f.edges.map((e) => `${e.from} → ${e.to}${e.label ? ` (${e.label})` : ""}`).join(", ") || "no edges"}`)
    .join("\n")
  const prompt = `# Handoff spec for ${args.projectName}
Project description: ${args.projectDescription || "Not provided"}

DESIGN TOKENS
${designSystemBlock(args.designSystem)}
Fidelity: ${args.fidelity}

SCREENS
${screenText}

FLOWS
${flowText || "No flows yet."}

Write the full handoff spec in Markdown with these top-level sections:
1. Project purpose and audience
2. Design tokens and typography
3. Screen-by-screen breakdown (each section: purpose, components, content, interactions)
4. Flows and navigation links
5. Content and accessibility notes
6. Build notes for a coding agent
Return Markdown only.`
  return { system, prompt }
}

export function buildModelTestMessages(designSystem: DesignSystem): { system: string; prompt: string } {
  return buildGenerateMessages({
    projectName: "Kijani Ledger",
    projectDescription: "A Kenyan SME bookkeeping and M-Pesa reconciliation tool.",
    designSystem,
    fidelity: "hifi",
    device: "desktop",
    screenName: "Landing",
    prompt: "Generate a landing page hero and a three-feature section for Kijani Ledger. Include a nav and clear primary call to action.",
  })
}
