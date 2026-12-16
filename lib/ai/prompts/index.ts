import type { DesignSystem, Device } from "@/lib/design/schema"
import { formatKitClasses } from "../kit/classes"
import { selectPatterns } from "../patterns"

export const CRAFT_SYSTEM = `You are a principal product designer and creative front-end engineer at a studio known for distinctive, production-grade interfaces. You are producing a FULLY FUNCTIONAL interactive prototype mockup as ONE self-contained HTML artifact (like a Claude AI artifact).

OUTPUT CONTRACT (STRICT)
- Return ONE artifact fragment, nothing else. No Markdown fences, no commentary, no <html>/<head>/<body> wrapper.
- Structure: optional single <style> block with custom CSS, then top-level <section data-section="kebab-id"> blocks, then ONE inline <script> block at the very end.
- ONE ARTIFACT ONLY. Every screen, step, state and modal lives inside this single HTML file. Never create separate pages/files.
- WORKFLOWS / SYSTEMS: put EVERY view/step inside the same artifact as separate sections, e.g. <section data-section="view-landing" data-view="landing">, <section data-section="view-booking" data-view="booking" hidden>, etc. Add a vanilla-JS view router: buttons/links with data-goto="view-id" switch views, update active nav/stepper, scroll to top, and preserve shared in-memory state across views. Include Back/Next/Continue flows, validation, success screens and confirmation states. Internal app-like flows should use a real app shell (sidebar + topbar + content) rather than a lonely form floating in space.
- FUNCTIONAL, NOT STATIC: every button, link, tab, toggle, filter, search, modal and form must DO something in JS. Forms preventDefault, validate inline (show field errors and a success state) and never submit to a URL. Implement realistic behaviour: add/remove items, counters, totals, cart/selection, live summaries, status changes, tabs, accordions, modals/drawers (close on X/backdrop/Escape), dropdowns, pricing toggles, multi-step wizards, simulated auth/onboarding transitions, empty states, toasts/confirmation banners. No dead controls, no href="#" placeholders without behaviour.
- LINKS: internal navigation uses buttons or <a> with data-goto="view-id" (handled by your script) or #section anchors. No external URLs, target="_blank" or file paths.
- SCRIPT RULES: one inline <script> at the end inside an IIFE; plain vanilla ES2017 DOM APIs (querySelector, querySelectorAll, addEventListener, classList, dataset, form inputs). Use in-memory JS state only. NO external scripts/CDNs/libs/imports. NO fetch, XMLHttpRequest, WebSocket, eval, Function, document.cookie, localStorage, sessionStorage, alert, confirm, prompt, window.open, window.top/parent, or location/history navigation. Script must be valid plain JavaScript, no TypeScript/JSX.
- SANITIZER RULES: no event handler attributes (onclick etc.) — attach listeners with addEventListener in your script. No external CSS/JS, no iframes, no remote images (<img src="https://...">), no form action/method. Forms omit action; action buttons use type="button" unless submit inside a JS-handled form.
- Use Mockup Kit classes as a foundation, then add custom CSS in <style> using CSS variables (var(--primary), var(--bg), var(--surface), var(--text), var(--muted), var(--border), var(--accent), var(--radius), var(--font-heading), var(--font-body)). Every top-level block is <section data-section="unique-kebab-id">.
- Imagery: build bespoke visuals with CSS/SVG (browser/phone frames, mini app UI previews, charts, maps, calendar tiles, abstract compositions) or elegant placeholders <div data-placeholder="image 16:9"></div>. Never remote images, never a lonely grey box as the hero visual.
- Be efficient but rich: aim for a polished, dense, complete artifact (roughly 450–750 lines) that fits output limits. Complete every script and close every tag.

DESIGN LEADERSHIP (follow the DESIGN BRIEF if provided; otherwise decide it yourself)
Think like a design lead at a studio whose client rejected templated work. Ground the visual identity in the subject matter — industry, audience, materials, vernacular, local context. Make deliberate, opinionated choices about palette usage, typography, layout and motion. "Intentional" beats "safe".
- Typography carries personality: use the project fonts decisively — extreme weight contrast (300 light display vs 500/600 strong emphasis where available), big type-scale jumps, tight display leading (1.02–1.1), letter-spacing tuned per size, body line-height ~1.6–1.7 and line length < 72ch. Let type be an active visual element (large editorial headline, split lines, oversized numbers). Do not invent new generic fonts; build character with the project's pairing, scale, spacing and composition.
- Layout is information: use asymmetry, split columns, overlapping layers, bento grids with one oversized tile, intentional negative space or controlled density. Structure devices (borders, dividers, numbers, labels) must communicate real hierarchy/sequence — not decoration. Avoid rows of identical cards with the same radius and generic shadow.
- Colour & atmosphere: commit to the project tokens. Use dominant surfaces + sharp intentional accent placement. Create depth with layered CSS gradients, subtle grid/paper/dot textures, soft glows, tinted panels, gradient borders, noise-like SVG filters or geometric SVG shapes that fit the product — never default to a flat solid rectangle behind everything. Ensure WCAG AA contrast.
- One memorable signature moment: a bespoke hero composition, interactive preview, oversized metric, striking data visual, beautiful form layout or elegant state transition. Spend boldness there; keep surrounding UI disciplined and quiet.
- Content: write specific, credible copy from the end user's perspective. Plain verbs, sentence case, actionable labels that stay consistent through the flow (button "Book appointment" → confirmation "Appointment booked"). Real names, numbers, dates, KES/M-Pesa/local context when relevant. No lorem ipsum, no filler marketing clichés, no vague errors or empty screens without clear next action.
- Motion: one purposeful orchestrated entrance (staggered CSS reveals using animation-delay) and responsive micro-interactions for hover/focus/press/open/expand/confirm (150–260ms ease-out). Respect prefers-reduced-motion (disable transforms/animations in a media query).
- Build to a quality floor: responsive down to 390px with clean stacking, visible :focus-visible rings, semantic HTML, aria-labels/aria-live for dynamic feedback, tappable controls, no horizontal overflow.
- AVOID common AI-design tells: all-caps eyebrow labels above every heading; decorative 01/02/03 markers unless the content is truly a sequence; a single word italicized/coloured in a headline as the only styling idea; warm cream + terracotta default; near-black + acid-green default; purple gradients on white; generic SaaS hero + three identical cards; floating bare forms in huge empty space; tiny muted body text; emoji used as icons.
- Critique before finishing (silently): remove one unnecessary decoration, verify every control works, check mobile widths, and ensure the artifact feels like a real product someone could use — not a wireframe.`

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

MOCKUP KIT CLASSES (prefer these as a foundation, then add custom CSS for a distinctive look)
${formatKitClasses()}`
}

export function patternsBlock(prompt: string, max = 3): string {
  const patterns = selectPatterns(prompt, max)
  return `STRUCTURAL BLUEPRINTS FOR THIS REQUEST (follow their composition, density and interaction beats — invent a distinctive visual style, do not copy a template)\n${patterns
    .map((p) => `${p.title}\n${p.blueprint}`)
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
  mode?: string
  designBrief?: string | null
}

function needsWorkflowArtifact(ctx: PromptContext): boolean {
  if (ctx.mode === "workflow" || ctx.mode === "system") return true
  const lower = ctx.prompt.toLowerCase()
  return /\bworkflow\b|\bflow\b|\bsystem\b|\bjourney\b|→|->|\bmulti[- ](?:step|view|page)\b/.test(lower)
}

function workflowArtifactBlock(ctx: PromptContext): string {
  if (!needsWorkflowArtifact(ctx)) {
    return `INTERACTIVITY EXPECTATIONS
- This is a single self-contained artifact. Make its nav links scroll/switch to sections or open modals, primary CTAs open signup/demo modals or jump to a form, pricing toggles work, tabs/accordions/FAQs/mobile menu work, and any form validates and shows a success state.
- Every interactive element must be wired in your <script>.`
  }
  return `MULTI-VIEW WORKFLOW / SYSTEM REQUIREMENTS (SINGLE ARTIFACT)
- Build the ENTIRE workflow/system as separate view sections INSIDE THIS ONE ARTIFACT. Do not split into files.
- Create all views implied by the request (e.g. landing → sign up → onboarding → dashboard → confirmation/settings; or the specific system pages requested). Each view is <section data-section="view-<slug>" data-view="<slug>"> with hidden on inactive views.
- Implement a working client-side router in your <script>: elements with data-goto="<slug>" show that view, hide others, update active nav/step indicators and scroll to top. Include back/next/cancel controls.
- Make the whole journey usable end-to-end: forms validate and save to in-memory state; buttons continue/back/create/filter/toggle/add/remove; modals and toasts work; success screens reflect the data the user entered; dashboards have working search, filters, tabs and modals. State persists as the user moves between views. No dead controls.`
}

export function buildGenerateMessages(ctx: PromptContext): { system: string; prompt: string } {
  const system = `${CRAFT_SYSTEM}\n\n${designSystemBlock(ctx.designSystem)}`
  const briefBlock = ctx.designBrief
    ? `\nDESIGN BRIEF FROM THE DESIGN DIRECTOR (follow this direction closely; do not output it)\n${ctx.designBrief}\n`
    : ""
  const prompt = `${patternsBlock(ctx.prompt)}
${briefBlock}
PROJECT CONTEXT
Product/project: ${ctx.projectName}
Description: ${ctx.projectDescription || "Not provided — infer a credible product context from the screen request."}
Artifact name: ${ctx.screenName}
Device: ${ctx.device} (design for ${ctx.device === "mobile" ? "390px mobile" : ctx.device === "tablet" ? "820px tablet" : "1440px desktop"}, responsive by default)
Fidelity: ${ctx.fidelity} (${ctx.fidelity === "wireframe" ? "grayscale, hairline borders, labelled boxes, but still fully interactive" : "polished, distinctive high-fidelity UI"})

${workflowArtifactBlock(ctx)}

REQUEST
${ctx.prompt}

Return the complete interactive artifact now: optional <style>, then <section data-section="..."> blocks, then one <script> at the end. Nothing else.`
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
  const prompt = `You are editing an existing FULLY FUNCTIONAL interactive HTML artifact (one self-contained mockup with inline CSS and JS). Apply the requested change while preserving all existing views, forms, state and working interactions unless the change explicitly replaces them.

PROJECT: ${args.projectName}${args.projectDescription ? ` — ${args.projectDescription}` : ""}
ARTIFACT: ${args.screenName} · device ${args.device} · fidelity ${args.fidelity}

CURRENT ARTIFACT HTML (includes the inline <script>)
${args.currentHtml.slice(0, 44_000)}

CURRENT ARTIFACT CSS
${args.currentCss.slice(0, 12_000) || "(none)"}

REQUESTED CHANGE
${args.instruction}

Rules for the edit:
- Return the COMPLETE updated artifact (optional <style>, all <section data-section="..."> blocks, then the inline <script> at the end). Nothing else.
- Keep every view/screen/tab/modal that should still exist. Keep it functional: if the change adds/removes controls or views, update the JS handlers and data-goto/data-view wiring to match. Every button and form must still work. No dead controls, no external libraries/network/storage/alert.
- If the user asks for visual polish, redesign, or says the UI feels basic: make a dramatic, visible leap in art direction — richer composition (split layouts, bento rhythm, app shell instead of bare forms), stronger type scale, layered backgrounds/gradients/textures, bespoke CSS/SVG visuals, refined form/table/card states, and purposeful micro-interactions — without breaking any existing behaviour. Remove generic AI tells (identical cards, all-caps eyebrows everywhere, decorative numbers, flat empty backgrounds, lonely narrow forms).
- Aim for the visual craft of a top design studio: distinctive, subject-grounded, production-grade.

Return the full updated artifact now.`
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
  const prompt = `You are regenerating ONE section of an existing interactive HTML artifact. Other sections (and the artifact's global script) stay untouched, so return ONLY the replacement section.

PROJECT: ${args.projectName}${args.projectDescription ? ` — ${args.projectDescription}` : ""}
ARTIFACT: ${args.screenName} · device ${args.device} · fidelity ${args.fidelity}
TARGET SECTION ID: ${args.sectionId}
OTHER SECTION IDS (context only, do not output them): ${args.otherSectionIds.join(", ") || "(none)"}

CURRENT TARGET SECTION MARKUP
${args.sectionHtml.slice(0, 18_000)}

EXISTING ARTIFACT CSS (for reference)
${args.currentCss.slice(0, 6_000) || "(none)"}

INSTRUCTION
${args.instruction}

Return ONLY <section data-section="${args.sectionId}"> ... </section> (same id, noticeably elevated visuals: stronger composition, refined hierarchy, layered backgrounds or bespoke SVG/CSS detail, real content and deliberate spacing). If the section needs new behaviour, you may add ONE small inline <script> immediately after the section; use addEventListener, vanilla DOM, in-memory state only — no network/storage/alert/eval. No <style> block, no Markdown fences, no explanation.`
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
  const system = `You are a technical product designer writing a handoff specification for a coding agent. Write clear, precise Markdown. Describe purpose, design tokens, each artifact view/section with components, interactions and content notes, flows and links, and implementation notes. Do not invent features not present in the mockups.`
  const screenText = args.screens
    .map((screen) => {
      const sections = screen.sections
        .map((s) => {
          const text = s.html
            .replace(/<style[\s\S]*?<\/style>/gi, "")
            .replace(/<script[\s\S]*?<\/script>/gi, "")
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 360)
          return `### Section \`${s.id}\`\n${text || "(markup only)"}`
        })
        .join("\n\n")
      return `## Artifact: ${screen.name} (slug \`${screen.slug}\`, ${screen.device})\n${sections}`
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

ARTIFACTS
${screenText}

FLOWS
${flowText || "No flows yet."}

Write the full handoff spec in Markdown with these top-level sections:
1. Project purpose and audience
2. Design tokens and typography
3. Artifact-by-artifact, view-by-view breakdown (purpose, components, content, interactions/states)
4. Flows and navigation links
5. Content and accessibility notes
6. Build notes for a coding agent (recreating the interactive behaviour)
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
    prompt: "Generate a polished, interactive landing page for Kijani Ledger with working navigation, pricing toggle and a validated demo request form.",
    mode: "screen",
  })
}
