import { z } from "zod"
import { getApiUser } from "@/lib/session"
import { getOwnedScreen } from "@/lib/access"
import { saveScreenVersion, touchProject } from "@/lib/screens/save"
import { sanitizeScreenCss, sanitizeScreenHtml } from "@/lib/html/sanitize"
import { hasSections } from "@/lib/html/sections"
import { jsonError } from "@/lib/http/ndjson"

const bodySchema = z.object({
  html: z.string().max(500_000),
  css: z.string().max(200_000).optional().default(""),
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
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Invalid request.")

  const html = sanitizeScreenHtml(parsed.data.html)
  const css = sanitizeScreenCss(parsed.data.css)
  if (!hasSections(html)) {
    return jsonError(400, "HTML must contain at least one <section data-section=\"...\"> block.", "no_sections")
  }

  const version = await saveScreenVersion({
    screenId,
    html,
    css,
    spec: null,
    prompt: "Manual code edit",
    kind: "manual",
    model: null,
  })
  await touchProject(owned.project.id)
  return Response.json({ version, html, css })
}
