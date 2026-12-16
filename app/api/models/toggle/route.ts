import { z } from "zod"
import { getApiUser } from "@/lib/session"
import { setModelActive } from "@/lib/ai/models"
import { jsonError } from "@/lib/http/ndjson"

const bodySchema = z.object({ id: z.string().uuid(), active: z.boolean() })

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
  if (!parsed.success) return jsonError(400, "Invalid request.")
  const row = await setModelActive(user.id, parsed.data.id, parsed.data.active)
  if (!row) return jsonError(404, "Model not found.")
  return Response.json({ model: row })
}
