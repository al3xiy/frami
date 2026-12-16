import { requireUser } from "@/lib/session"
import { getLatestModelsFetch, getOrCreateAiSettings, getRoleAssignments, listModels } from "@/lib/ai/models"
import { hasApiKey as providerHasApiKey, resolveBaseUrl } from "@/lib/ai/provider"
import { autoAssignBestModels } from "@/lib/ai/auto"
import { ModelsSettings, type ModelRow, type SettingsRole } from "@/components/settings/ModelsSettings"

export const metadata = { title: "AI models" }

export default async function ModelsSettingsPage() {
  const user = await requireUser()
  const settings = await getOrCreateAiSettings(user.id)
  let modelRows = await listModels(user.id)
  let assignments = await getRoleAssignments(user.id)
  let bootstrapError: string | null = null

  // First run with an API key: fetch the live model list and auto-select the most capable models.
  if (
    providerHasApiKey() &&
    (modelRows.filter((m) => m.active).length === 0 || assignments.generator.length === 0)
  ) {
    try {
      const auto = await autoAssignBestModels(user.id, { force: false })
      assignments = auto.assignments
      modelRows = await listModels(user.id)
    } catch (err) {
      bootstrapError = err instanceof Error ? err.message : "Could not reach the AI provider yet."
    }
  }

  const latestFetch = await getLatestModelsFetch(user.id)

  const models: ModelRow[] = modelRows.map((m) => ({
    id: m.id,
    providerKey: m.providerKey,
    modelId: m.modelId,
    ownedBy: m.ownedBy,
    contextWindow: m.contextWindow,
    active: m.active,
    supportsJson: m.supportsJson,
    lastTest: m.lastTest ?? null,
    fetchedAt: m.fetchedAt.toISOString(),
  }))

  return (
    <ModelsSettings
      initialSettings={{
        baseUrl: settings.baseUrl,
        excludePatterns: settings.excludePatterns,
      }}
      defaultBaseUrl={resolveBaseUrl(null)}
      hasApiKey={providerHasApiKey()}
      initialModels={models}
      initialAssignments={assignments as SettingsRole}
      initialFetchedAt={latestFetch?.fetchedAt?.toISOString() ?? null}
      initialProviderError={bootstrapError}
    />
  )
}
