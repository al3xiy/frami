import { z } from "zod"
import { getApiUser } from "@/lib/session"
import { getRoleAssignments, setRoleModels } from "@/lib/ai/models"
import { isRoleId } from "@/lib/ai/roles"
import { jsonError } from "@/lib/http/ndjson"

const putSchema = z.object({
  role: z.string(),
  modelIds: z.array(z.string().min(1).max(200)).max(20),
})

export async function GET(request: Request) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  return Response.json({ assignments: await getRoleAssignments(user.id) })
}

export async function PUT(request: Request) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  let json: unknown
  try {
    json = await request.json()
  } catch {
    return jsonError(400, "Invalid JSON body.")
  }
  const parsed = putSchema.safeParse(json)
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Invalid request.")
  if (!isRoleId(parsed.data.role)) return jsonError(400, "Unknown role.")

  const modelIds = await setRoleModels(user.id, parsed.data.role, parsed.data.modelIds)
  return Response.json({ role: parsed.data.role, modelIds })
}
