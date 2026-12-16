import type { AiRole } from "@/lib/design/schema"

export type RankableModel = {
  modelId: string
  ownedBy?: string | null
  contextWindow?: number | null
  active?: boolean
}

// Non-chat model families are filtered ahead of ranking, but keep an extra guard here.
const NON_CHAT_HINTS = ["whisper", "guard", "tts", "orpheus", "playai", "embed", "moderation", "rerank", "speech", "audio", "transcribe", "dall-e", "image"]

const CAPABILITY_HINTS = [
  "versatile",
  "instruct",
  "chat",
  "reasoning",
  "reasoner",
  "thinking",
  "large",
  "kimi",
  "qwen",
  "deepseek",
  "maverick",
  "command",
  "mixtral",
  "gpt-oss",
  "sonnet",
]

const SPEED_HINTS = ["instant", "mini", "small", "lite", "tiny", "flash"]

/**
 * Heuristic capability score derived ONLY from the provider's live metadata
 * (model id, parameter count in the id, context window, ownership).
 * No model IDs are hardcoded: any OpenAI-compatible provider's list works.
 */
export function scoreModelForCapability(model: RankableModel): number {
  const id = model.modelId.toLowerCase()
  if (NON_CHAT_HINTS.some((h) => id.includes(h))) return -1000

  let score = 0

  // Context window: bigger context is a strong signal for complex generation/planning.
  if (model.contextWindow && model.contextWindow > 0) {
    score += Math.min(45, Math.log2(model.contextWindow / 4096) * 10)
  }

  // Parameter count embedded in the model name, e.g. "70b", "120b", "8b".
  const paramMatch = id.match(/(\d+(?:\.\d+)?)\s*b(?:\b|-|_|\/|$)/)
  if (paramMatch) {
    const billions = Number(paramMatch[1])
    if (Number.isFinite(billions) && billions > 0) {
      score += Math.min(30, Math.log2(billions + 1) * 5)
    }
  }

  for (const hint of CAPABILITY_HINTS) {
    if (id.includes(hint)) score += 4
  }
  for (const hint of SPEED_HINTS) {
    if (id.includes(hint)) score -= 6
  }
  if (id.includes("preview") || id.includes("experimental")) score += 1
  // Prefer general-purpose instruct/chat models slightly over pure base models.
  if (id.includes("base")) score -= 5
  if (id.includes("vision")) score -= 2

  return score
}

export function rankModelsByCapability<T extends RankableModel>(models: T[]): T[] {
  return [...models].sort((a, b) => {
    const diff = scoreModelForCapability(b) - scoreModelForCapability(a)
    if (diff !== 0) return diff
    const ctx = (b.contextWindow ?? 0) - (a.contextWindow ?? 0)
    if (ctx !== 0) return ctx
    return a.modelId.localeCompare(b.modelId)
  })
}

export type AutoAssignPlan = Record<AiRole, string[]>

/**
 * Build an ordered fallback chain per role from the ranked active models.
 * Complex/creative roles (generator, planner, spec) start with the most capable
 * models; the editor gets the same capability ordering so edits are reliable,
 * with lower-ranked active models as fallbacks for rate limits.
 */
export function planAutoAssignments<T extends RankableModel>(models: T[]): AutoAssignPlan {
  const active = rankModelsByCapability(models.filter((m) => m.active !== false && scoreModelForCapability(m) > -1000))
  const ids = active.map((m) => m.modelId)
  const pick = (count: number) => ids.slice(0, Math.max(0, Math.min(count, ids.length)))
  const generator = pick(3)
  const editor = pick(3)
  const planner = pick(2)
  const spec = pick(2)

  // Ensure auxiliary chains are never empty when models exist.
  return {
    generator,
    editor: editor.length > 0 ? editor : generator,
    planner: planner.length > 0 ? planner : generator,
    spec: spec.length > 0 ? spec : generator,
  }
}
