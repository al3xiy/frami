import { and, eq } from "drizzle-orm"
import { z } from "zod"
import { db } from "@/db"
import { screens } from "@/db/schema/app"
import { getApiUser } from "@/lib/session"
import { getOwnedScreen } from "@/lib/access"
import { jsonError } from "@/lib/http/ndjson"

const patchSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  device: z.enum(["desktop", "tablet", "mobile"]).optional(),
})

export async function PATCH(request: Request, { params }: { params: Promise<{ screenId: string }> }) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  const { screenId } = await params
  const owned = await getOwnedScreen(user.id, screenId)
  if (!owned) return jsonError(404, "Screen not found.", "not_found")

  let json: unknown
  try {
    json = await request.json()
  } catch {
    return jsonError(400, "Invalid JSON body.")
  }
  const parsed = patchSchema.safeParse(json)
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Invalid request.")

  const patch: Record<string, unknown> = { updatedAt: new Date() }
  if (parsed.data.name !== undefined) patch.name = parsed.data.name
  if (parsed.data.device !== undefined) patch.device = parsed.data.device

  const [screen] = await db
    .update(screens)
    .set(patch)
    .where(and(eq(screens.id, screenId), eq(screens.projectId, owned.project.id)))
    .returning()
  return Response.json({ screen })
}

export async function DELETE(request: Request, { params }: { params: Promise<{ screenId: string }> }) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  const { screenId } = await params
  const owned = await getOwnedScreen(user.id, screenId)
  if (!owned) return jsonError(404, "Screen not found.", "not_found")
  await db.delete(screens).where(and(eq(screens.id, screenId), eq(screens.projectId, owned.project.id)))
  return Response.json({ ok: true })
}
