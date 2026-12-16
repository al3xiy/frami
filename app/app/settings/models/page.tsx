import { requireUser } from "@/lib/session"
import { getLatestModelsFetch, getOrCreateAiSettings, getRoleAssignments, listModels } from "@/lib/ai/models"
import { resolveBaseUrl } from "@/lib/ai/provider"
import { ModelsSettings, type ModelRow, type SettingsRole } from "@/components/settings/ModelsSettings"

export const metadata = { title: "AI models" }

export default async function ModelsSettingsPage() {
  const user = await requireUser()
  const settings = await getOrCreateAiSettings(user.id)
  const [modelRows, assignments, latestFetch] = await Promise.all([
    listModels(user.id),
    getRoleAssignments(user.id),
    getLatestModelsFetch(user.id),
  ])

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
      hasApiKey={Boolean(process.env.AI_API_KEY)}
      initialModels={models}
      initialAssignments={assignments as SettingsRole}
      initialFetchedAt={latestFetch?.fetchedAt?.toISOString() ?? null}
    />
  )
}
