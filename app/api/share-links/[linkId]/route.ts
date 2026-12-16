import { and, eq } from "drizzle-orm"
import { z } from "zod"
import { db } from "@/db"
import { projects, shareLinks } from "@/db/schema/app"
import { getApiUser } from "@/lib/session"
import { hashPassword } from "@/lib/share/password"
import { jsonError } from "@/lib/http/ndjson"

const patchSchema = z.object({
  revoked: z.boolean().optional(),
  allowComments: z.boolean().optional(),
  password: z.string().max(128).nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
})

async function getOwnedLink(userId: string, linkId: string) {
  const [row] = await db
    .select({ link: shareLinks })
    .from(shareLinks)
    .innerJoin(projects, eq(shareLinks.projectId, projects.id))
    .where(and(eq(shareLinks.id, linkId), eq(projects.userId, userId)))
    .limit(1)
  return row?.link ?? null
}

export async function PATCH(request: Request, { params }: { params: Promise<{ linkId: string }> }) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  const { linkId } = await params
  const existing = await getOwnedLink(user.id, linkId)
  if (!existing) return jsonError(404, "Share link not found.", "not_found")

  let json: unknown
  try {
    json = await request.json()
  } catch {
    return jsonError(400, "Invalid JSON body.")
  }
  const parsed = patchSchema.safeParse(json)
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Invalid request.")

  const patch: Record<string, unknown> = {}
  if (parsed.data.revoked !== undefined) patch.revokedAt = parsed.data.revoked ? new Date() : null
  if (parsed.data.allowComments !== undefined) patch.allowComments = parsed.data.allowComments
  if (parsed.data.password !== undefined) patch.passwordHash = parsed.data.password ? hashPassword(parsed.data.password) : null
  if (parsed.data.expiresAt !== undefined) patch.expiresAt = parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null

  const [link] = await db.update(shareLinks).set(patch).where(eq(shareLinks.id, linkId)).returning()
  return Response.json({ link: { ...link, passwordHash: undefined } })
}

export async function DELETE(request: Request, { params }: { params: Promise<{ linkId: string }> }) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  const { linkId } = await params
  const existing = await getOwnedLink(user.id, linkId)
  if (!existing) return jsonError(404, "Share link not found.", "not_found")
  await db.delete(shareLinks).where(eq(shareLinks.id, linkId))
  return Response.json({ ok: true })
}
