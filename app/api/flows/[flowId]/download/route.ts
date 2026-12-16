import { and, eq } from "drizzle-orm"
import { db } from "@/db"
import { flowNodes, flows, projects, screens } from "@/db/schema/app"
import { getApiUser } from "@/lib/session"
import { buildExportZip } from "@/lib/export/export"
import { jsonError } from "@/lib/http/ndjson"

export const runtime = "nodejs"

function safeFilename(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "workflow"
}

export async function GET(request: Request, { params }: { params: Promise<{ flowId: string }> }) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  const { flowId } = await params

  const [owned] = await db
    .select({ flow: flows, project: projects })
    .from(flows)
    .innerJoin(projects, eq(flows.projectId, projects.id))
    .where(and(eq(flows.id, flowId), eq(projects.userId, user.id)))
    .limit(1)
  if (!owned) return jsonError(404, "Flow not found.", "not_found")

  const nodes = await db.select().from(flowNodes).where(eq(flowNodes.flowId, flowId))
  const projectScreens = await db.select().from(screens).where(eq(screens.projectId, owned.project.id))
  const byId = new Map(projectScreens.map((s) => [s.id, s]))
  const ordered = nodes
    .map((n, index) => ({ screen: byId.get(n.screenId), index, y: n.y, x: n.x }))
    .filter((item): item is { screen: typeof projectScreens[number]; index: number; y: number; x: number } => Boolean(item.screen))
    .sort((a, b) => a.y - b.y || a.x - b.x || a.index - b.index)
    .map((item) => item.screen)

  const flowScreens = ordered.length > 0 ? ordered : projectScreens
  const zip = buildExportZip(
    {
      name: `${owned.project.name} — ${owned.flow.name}`,
      description: owned.project.description,
      designSystem: owned.project.designSystem,
      fidelity: owned.project.fidelity,
    },
    flowScreens.map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      html: s.html,
      css: s.css,
      device: s.device,
    }))
  )

  const filename = `${safeFilename(owned.flow.name)}-html-files.zip`
  const body = zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.byteLength) as ArrayBuffer
  return new Response(body, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  })
}
