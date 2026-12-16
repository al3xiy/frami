import { z } from "zod"
import { getApiUser } from "@/lib/session"
import { getOwnedProject } from "@/lib/access"
import { createScreen, reorderScreens, touchProject } from "@/lib/screens/save"
import { jsonError } from "@/lib/http/ndjson"

const postSchema = z.object({
  name: z.string().trim().min(1).max(80),
  device: z.enum(["desktop", "tablet", "mobile"]).optional(),
})

const patchSchema = z.object({
  orderedIds: z.array(z.string().uuid()).max(200),
})

export async function POST(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  const { projectId } = await params
  const project = await getOwnedProject(user.id, projectId)
  if (!project) return jsonError(404, "Project not found.", "not_found")

  let json: unknown
  try {
    json = await request.json()
  } catch {
    return jsonError(400, "Invalid JSON body.")
  }
  const parsed = postSchema.safeParse(json)
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Invalid request.")

  const screen = await createScreen({
    projectId,
    name: parsed.data.name,
    device: parsed.data.device ?? "desktop",
  })
  await touchProject(projectId)
  return Response.json({ screen })
}

export async function PATCH(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  const { projectId } = await params
  const project = await getOwnedProject(user.id, projectId)
  if (!project) return jsonError(404, "Project not found.", "not_found")

  let json: unknown
  try {
    json = await request.json()
  } catch {
    return jsonError(400, "Invalid JSON body.")
  }
  const parsed = patchSchema.safeParse(json)
  if (!parsed.success) return jsonError(400, "Invalid request.")
  await reorderScreens(projectId, parsed.data.orderedIds)
  return Response.json({ ok: true })
}
