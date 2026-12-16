import { getApiUser } from "@/lib/session"
import { getRoleAssignments, refreshModelsForUser } from "@/lib/ai/models"
import { autoAssignBestModels } from "@/lib/ai/auto"
import { ProviderError } from "@/lib/ai/provider"
import { jsonError } from "@/lib/http/ndjson"

export const runtime = "nodejs"
export const maxDuration = 60

export async function POST(request: Request) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  try {
    const result = await refreshModelsForUser(user.id)
    let assignments = await getRoleAssignments(user.id)
    if (assignments.generator.length === 0 && result.models.some((m) => m.active)) {
      try {
        const auto = await autoAssignBestModels(user.id, { force: false })
        assignments = auto.assignments
      } catch {
        // Keep the refreshed list even if auto-assignment fails.
      }
    }
    return Response.json({
      models: result.models,
      fetchedAt: result.fetchedAt,
      baseUrl: result.baseUrl,
      assignments,
    })
  } catch (err) {
    if (err instanceof ProviderError) {
      return jsonError(502, err.message, "provider_error")
    }
    const message = err instanceof Error ? err.message : "Could not refresh models."
    return jsonError(502, message, "provider_error")
  }
}
