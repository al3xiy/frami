import { z } from "zod"
import { getApiUser } from "@/lib/session"
import { testModelForUser } from "@/lib/ai/test-model"
import { friendlyAiError } from "@/lib/ai/fallback"
import { jsonError } from "@/lib/http/ndjson"

export const runtime = "nodejs"
export const maxDuration = 120

const bodySchema = z.object({ modelId: z.string().min(1).max(200) })

export async function POST(request: Request) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  let json: unknown
  try {
    json = await request.json()
  } catch {
    return jsonError(400, "Invalid JSON body.")
  }
  const parsed = bodySchema.safeParse(json)
  if (!parsed.success) return jsonError(400, "Choose a model to test.")

  try {
    const result = await testModelForUser(user.id, parsed.data.modelId)
    return Response.json({ result })
  } catch (err) {
    const friendly = friendlyAiError(err)
    const message = err instanceof Error ? err.message : friendly.message
    return jsonError(friendly.status === 409 ? 400 : friendly.status, message, friendly.code)
  }
}
