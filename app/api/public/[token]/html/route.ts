import { eq } from "drizzle-orm"
import { db } from "@/db"
import { screens } from "@/db/schema/app"
import { getRequestCookieUnlocked, getValidShare } from "@/lib/share/access"
import { buildStandaloneScreenHtml } from "@/lib/export/export"
import { jsonError } from "@/lib/http/ndjson"

export const runtime = "nodejs"

export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const valid = await getValidShare(token)
  if (!valid) return jsonError(404, "This link is no longer available.", "not_found")
  const { link, project } = valid
  if (!getRequestCookieUnlocked(request, token, link)) {
    return jsonError(403, "Password required.", "locked")
  }
  const url = new URL(request.url)
  const screenId = url.searchParams.get("screenId")
  const projectScreens = await db.select().from(screens).where(eq(screens.projectId, project.id))
  let visible = projectScreens
  if (link.scope === "screen" && link.screenId) visible = visible.filter((s) => s.id === link.screenId)
  const target = screenId ? visible.find((s) => s.id === screenId) : visible[0]
  if (!target) return jsonError(404, "HTML file not found.", "not_found")

  const knownSlugs = new Set(visible.map((s) => s.slug))
  const html = buildStandaloneScreenHtml(
    {
      name: project.name,
      description: project.description,
      designSystem: project.designSystem,
      fidelity: project.fidelity,
    },
    {
      id: target.id,
      name: target.name,
      slug: target.slug,
      html: target.html,
      css: target.css,
      device: target.device,
    },
    { knownSlugs }
  )
  const filename = `${target.slug.replace(/[^a-zA-Z0-9-_]+/g, "-") || "mockup"}.html`
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  })
}
