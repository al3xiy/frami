import { getApiUser } from "@/lib/session"
import { getOwnedScreen } from "@/lib/access"
import { getProjectScreens } from "@/lib/screens/save"
import { buildStandaloneScreenHtml } from "@/lib/export/export"
import { jsonError } from "@/lib/http/ndjson"

export const runtime = "nodejs"

function safeHeaderFilename(name: string) {
  return name.replace(/[^a-zA-Z0-9-_]+/g, "-").replace(/^-|-$/g, "") || "mockup"
}

export async function GET(request: Request, { params }: { params: Promise<{ screenId: string }> }) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  const { screenId } = await params
  const owned = await getOwnedScreen(user.id, screenId)
  if (!owned) return jsonError(404, "HTML file not found.", "not_found")

  const projectScreens = await getProjectScreens(owned.project.id)
  const knownSlugs = new Set(projectScreens.map((s) => s.slug))
  const html = buildStandaloneScreenHtml(
    {
      name: owned.project.name,
      description: owned.project.description,
      designSystem: owned.project.designSystem,
      fidelity: owned.project.fidelity,
    },
    {
      id: owned.screen.id,
      name: owned.screen.name,
      slug: owned.screen.slug,
      html: owned.screen.html,
      css: owned.screen.css,
      device: owned.screen.device,
    },
    { knownSlugs }
  )

  const download = new URL(request.url).searchParams.get("download") === "1"
  const filename = `${safeHeaderFilename(owned.screen.slug)}.html`
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  })
}
