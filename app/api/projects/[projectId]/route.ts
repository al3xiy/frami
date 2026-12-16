import { and, eq } from "drizzle-orm"
import { z } from "zod"
import { db } from "@/db"
import { projects } from "@/db/schema/app"
import { getApiUser } from "@/lib/session"
import { getOwnedProject } from "@/lib/access"
import { designSystemSchema, fidelitySchema } from "@/lib/design/schema"
import { jsonError } from "@/lib/http/ndjson"

const patchSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  designSystem: designSystemSchema.optional(),
  fidelity: fidelitySchema.optional(),
})

export async function PATCH(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  const { projectId } = await params
  const existing = await getOwnedProject(user.id, projectId)
  if (!existing) return jsonError(404, "Project not found.", "not_found")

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
  if (parsed.data.description !== undefined) patch.description = parsed.data.description || null
  if (parsed.data.designSystem !== undefined) patch.designSystem = parsed.data.designSystem
  if (parsed.data.fidelity !== undefined) patch.fidelity = parsed.data.fidelity

  const [project] = await db
    .update(projects)
    .set(patch)
    .where(and(eq(projects.id, projectId), eq(projects.userId, user.id)))
    .returning()
  return Response.json({ project })
}

export async function DELETE(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  const { projectId } = await params
  const existing = await getOwnedProject(user.id, projectId)
  if (!existing) return jsonError(404, "Project not found.", "not_found")
  await db.delete(projects).where(and(eq(projects.id, projectId), eq(projects.userId, user.id)))
  return Response.json({ ok: true })
}
