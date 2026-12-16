import type { DesignSystem } from "@/lib/design/schema"
import { generateTextWithFallback } from "@/lib/ai/fallback"
import { extractJsonObject } from "@/lib/ai/json"
import { artifactSpecSchema, buildSpecPrompt, SPEC_SYSTEM, type ArtifactSpec } from "./spec"

function normalizeSpec(raw: unknown): ArtifactSpec {
  const spec = artifactSpecSchema.parse(raw)
  const seen = new Set<string>()
  spec.views = spec.views.map((view, index) => {
    let id = String(view.id || `view-${index + 1}`).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || `view-${index + 1}`
    while (seen.has(id)) id = `${id}-${index + 1}`
    seen.add(id)
    return {
      ...view,
      id,
      blocks: Array.isArray(view.blocks) ? view.blocks : [],
    }
  })
  if (!spec.product.logoMark) {
    const initials = spec.product.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("")
    spec.product.logoMark = initials || "F"
  }
  return spec
}

export function validateSpecText(text: string): string | null {
  try {
    const raw = extractJsonObject(text)
    const parsed = artifactSpecSchema.safeParse(raw)
    if (!parsed.success) return parsed.error.issues[0]?.message || "Invalid spec shape"
    if (!Array.isArray(parsed.data.views) || parsed.data.views.length === 0) return "At least one view is required"
    for (const view of parsed.data.views) {
      if (!view || typeof view.id !== "string" || typeof view.name !== "string") return "Every view needs an id and name"
      if (view.blocks !== undefined && !Array.isArray(view.blocks)) return "View blocks must be an array"
    }
    return null
  } catch {
    return "Response was not valid JSON"
  }
}

export async function generateArtifactSpec(args: {
  userId: string
  projectName: string
  projectDescription: string | null
  designSystem: DesignSystem
  fidelity: string
  device: string
  artifactName: string
  prompt: string
  mode?: string
  editInstruction?: string
  currentSpec?: unknown
}): Promise<{ spec: ArtifactSpec; modelId: string }> {
  const prompt = buildSpecPrompt({
    projectName: args.projectName,
    projectDescription: args.projectDescription,
    designSystem: args.designSystem,
    fidelity: args.fidelity,
    device: args.device,
    artifactName: args.artifactName,
    prompt: args.prompt,
    mode: args.mode,
    editInstruction: args.editInstruction,
    currentSpec: args.currentSpec,
  })
  const result = await generateTextWithFallback({
    userId: args.userId,
    role: "generator",
    kind: args.editInstruction ? "spec_edit" : "spec_generate",
    system: SPEC_SYSTEM,
    prompt,
    maxOutputTokens: 6000,
    validateText: validateSpecText,
  })
  const spec = normalizeSpec(extractJsonObject(result.text))
  return { spec, modelId: result.modelId }
}
