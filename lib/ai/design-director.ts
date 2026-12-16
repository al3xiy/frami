import type { DesignSystem, Device } from "@/lib/design/schema"
import { generateTextWithFallback } from "./fallback"

export const DESIGN_DIRECTOR_SYSTEM = `You are the Design Director at a studio known for giving every client a distinct, memorable visual identity. You do NOT write code. You create a razor-sharp design brief that another senior designer will implement as one interactive HTML artifact.

Think like a top product designer, not a template generator. Ground the direction in the subject matter (the product, audience, industry, local context and job to be done) so the result could not belong to another client.

Return a compact brief (140–220 words, plain text with short labelled lines) covering:
- CONCEPT: one specific point of view / metaphor for this product (not "modern and clean").
- SIGNATURE: the one memorable visual moment or composition (e.g. oversized live metric, split editorial headline with product artifact, layered dashboard preview, calendar-led booking composition).
- LAYOUT: explicit spatial structure with an ASCII wireframe for the main view(s) showing proportions, alignment, sidebar/main or split columns, content density; note mobile stacking.
- TYPE & COLOR: how to use the project's tokens/fonts decisively: weight extremes (light display vs strong labels), type scale jumps, letter-spacing, which surfaces are tinted, where the single accent appears, background atmosphere (layered gradients, grid/paper texture, soft glow, geometric SVG). Keep the project palette/fonts as the base.
- CONTENT: concrete copy tone and 3-5 specific content details/numbers/proof elements for this subject.
- INTERACTION: the 3-5 most important functional interactions/states and one purposeful motion moment (page-load reveal, step transition, modal, toast, live summary). Include prefers-reduced-motion.

AVOID generic AI-design tells: all-caps eyebrow labels above every heading, decorative 01/02/03 numbers unless truly sequential, single-word italic accent clichés, cream + terracotta default, near-black + acid-green default, rows of identical rounded cards with the same grey shadow, purple gradient on white, endless centered hero + three cards, unlabelled grey image boxes, tiny muted text, huge empty space.
Do NOT output HTML, CSS, JS or markdown fences — only the brief.`

export async function generateDesignBrief(args: {
  userId: string
  projectName: string
  projectDescription: string | null
  designSystem: DesignSystem
  fidelity: string
  device: Device
  artifactName: string
  prompt: string
  mode?: string
}): Promise<string | null> {
  const ds = args.designSystem
  const prompt = `BRIEF
Product: ${args.projectName}
Description: ${args.projectDescription || "Infer a credible product, audience and context from the request."}
Artifact: ${args.artifactName}
Request: ${args.prompt}
Mode: ${args.mode || "screen"} (if workflow/system, all views live in this one artifact with a data-view router)
Device: ${args.device}. Fidelity: ${args.fidelity}.
Locked project tokens — use these as the base palette/fonts: bg ${ds.colors.bg}, surface ${ds.colors.surface}, text ${ds.colors.text}, muted ${ds.colors.muted}, border ${ds.colors.border}, primary ${ds.colors.primary}, accent ${ds.colors.accent}. Heading font: ${ds.fonts.heading}. Body font: ${ds.fonts.body}. Radius ${ds.radius}px. Tone: ${ds.tone}.

Write the compact design brief now (no code).`

  try {
    const result = await generateTextWithFallback({
      userId: args.userId,
      role: "planner",
      kind: "design_brief",
      system: DESIGN_DIRECTOR_SYSTEM,
      prompt,
      maxOutputTokens: 650,
      validateText: (text) => (text.trim().length < 40 ? "Design brief was too short" : null),
    })
    return result.text.trim().slice(0, 2600)
  } catch {
    // A design brief is an enhancement; never block generation if the planner is unavailable/rate-limited.
    return null
  }
}
