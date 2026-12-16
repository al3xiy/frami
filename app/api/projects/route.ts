import { z } from "zod"
import { db } from "@/db"
import { projects } from "@/db/schema/app"
import { getApiUser } from "@/lib/session"
import { DEFAULT_DESIGN_SYSTEM } from "@/lib/design/presets"
import { jsonError } from "@/lib/http/ndjson"

const bodySchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(2000).optional().nullable(),
})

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
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Invalid request.")
  const [project] = await db
    .insert(projects)
    .values({
      userId: user.id,
      name: parsed.data.name,
      description: parsed.data.description || null,
      designSystem: DEFAULT_DESIGN_SYSTEM,
      fidelity: "hifi",
    })
    .returning()
  return Response.json({ project })
}
