import type { AiRole } from "@/lib/design/schema"
import {
  getActiveRoleChain,
  getRoleAssignments,
  listModels,
  refreshModelsForUser,
  setRoleModels,
} from "./models"
import { hasApiKey, MissingAiKeyError } from "./provider"
import { planAutoAssignments, type AutoAssignPlan } from "./recommend"

export type AutoAssignResult = {
  assignments: AutoAssignPlan
  models: Awaited<ReturnType<typeof listModels>>
  fetched: boolean
  changed: boolean
}

const ROLE_ORDER: AiRole[] = ["generator", "editor", "planner", "spec"]

export async function autoAssignBestModels(
  userId: string,
  options: { force?: boolean } = {}
): Promise<AutoAssignResult> {
  let rows = await listModels(userId)
  let fetched = false

  if (rows.filter((m) => m.active).length === 0) {
    if (!hasApiKey()) throw new MissingAiKeyError()
    const refreshed = await refreshModelsForUser(userId)
    rows = refreshed.models
    fetched = true
  }

  const activeRows = rows.filter((m) => m.active)
  if (activeRows.length === 0) {
    return {
      assignments: { generator: [], editor: [], planner: [], spec: [] },
      models: rows,
      fetched,
      changed: false,
    }
  }

  const plan = planAutoAssignments(
    activeRows.map((m) => ({
      modelId: m.modelId,
      ownedBy: m.ownedBy,
      contextWindow: m.contextWindow,
      active: m.active,
    }))
  )

  const current = await getRoleAssignments(userId)
  const next: AutoAssignPlan = { generator: [], editor: [], planner: [], spec: [] }
  let changed = false

  for (const role of ROLE_ORDER) {
    const existing = current[role]
    const shouldReplace = options.force || existing.length === 0
    next[role] = shouldReplace ? plan[role] : existing
    if (shouldReplace && JSON.stringify(existing) !== JSON.stringify(next[role])) {
      await setRoleModels(userId, role, next[role])
      changed = true
    }
  }

  return { assignments: next, models: rows, fetched, changed }
}

/** Make sure a generator (and therefore the generator-fallback chain) is ready. */
export async function ensureAutoConfigured(userId: string): Promise<{
  configured: boolean
  fetched: boolean
}> {
  const chain = await getActiveRoleChain(userId, "generator")
  if (chain.length > 0) return { configured: true, fetched: false }
  const result = await autoAssignBestModels(userId, { force: false })
  return { configured: result.assignments.generator.length > 0, fetched: result.fetched }
}
