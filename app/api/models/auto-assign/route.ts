import { getApiUser } from "@/lib/session"
import { autoAssignBestModels } from "@/lib/ai/auto"
import { friendlyAiError } from "@/lib/ai/fallback"
import { jsonError } from "@/lib/http/ndjson"

export const runtime = "nodejs"
export const maxDuration = 60

export async function POST(request: Request) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  try {
    const result = await autoAssignBestModels(user.id, { force: true })
    return Response.json({
      assignments: result.assignments,
      models: result.models,
      fetched: result.fetched,
      changed: result.changed,
    })
  } catch (err) {
    const friendly = friendlyAiError(err)
    return jsonError(friendly.status, friendly.message, friendly.code)
  }
}
