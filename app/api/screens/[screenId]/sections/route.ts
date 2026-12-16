import { z } from "zod"
import { getApiUser } from "@/lib/session"
import { getOwnedScreen } from "@/lib/access"
import { saveScreenVersion, touchProject } from "@/lib/screens/save"
import { moveSection, removeSection, hasSections } from "@/lib/html/sections"
import { jsonError } from "@/lib/http/ndjson"

const bodySchema = z.object({
  action: z.enum(["delete", "move"]),
  sectionId: z.string().min(1).max(80),
  direction: z.union([z.literal(-1), z.literal(1)]).optional(),
})

export async function POST(request: Request, { params }: { params: Promise<{ screenId: string }> }) {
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
  const parsed = bodySchema.safeParse(json)
  if (!parsed.success) return jsonError(400, "Invalid request.")

  let nextHtml = owned.screen.html
  let prompt = ""
  if (parsed.data.action === "delete") {
    const result = removeSection(owned.screen.html, parsed.data.sectionId)
    if (!result.removed) return jsonError(404, "Section not found.")
    nextHtml = result.html
    prompt = `Deleted section ${parsed.data.sectionId}`
  } else {
    if (!parsed.data.direction) return jsonError(400, "Direction is required.")
    const result = moveSection(owned.screen.html, parsed.data.sectionId, parsed.data.direction)
    if (!result.moved) return jsonError(400, "Section cannot move further.")
    nextHtml = result.html
    prompt = `Moved section ${parsed.data.sectionId}`
  }

  if (!hasSections(nextHtml)) {
    return jsonError(400, "A screen needs at least one section. Delete the screen instead.")
  }

  const version = await saveScreenVersion({
    screenId,
    html: nextHtml,
    css: owned.screen.css,
    spec: null,
    prompt,
    kind: "manual",
    model: null,
  })
  await touchProject(owned.project.id)
  return Response.json({ version, html: nextHtml, css: owned.screen.css })
}
