import { eq } from "drizzle-orm"
import { z } from "zod"
import { db } from "@/db"
import { user as userTable } from "@/db/schema/auth"
import { getApiUser } from "@/lib/session"
import { jsonError } from "@/lib/http/ndjson"

const patchSchema = z.object({
  name: z.string().trim().min(2).max(80),
})

export async function PATCH(request: Request) {
  const current = await getApiUser(request)
  if (!current) return jsonError(401, "Unauthorized", "unauthorized")
  let json: unknown
  try {
    json = await request.json()
  } catch {
    return jsonError(400, "Invalid JSON body.")
  }
  const parsed = patchSchema.safeParse(json)
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Invalid request.")
  await db
    .update(userTable)
    .set({ name: parsed.data.name, updatedAt: new Date() })
    .where(eq(userTable.id, current.id))
  return Response.json({ ok: true, name: parsed.data.name })
}

export async function DELETE(request: Request) {
  const current = await getApiUser(request)
  if (!current) return jsonError(401, "Unauthorized", "unauthorized")
  // Deleting the user cascades to sessions, accounts, projects, screens, AI data and usage.
  await db.delete(userTable).where(eq(userTable.id, current.id))
  return Response.json({ ok: true })
}
