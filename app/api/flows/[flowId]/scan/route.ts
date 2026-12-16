import { and, eq } from "drizzle-orm"
import { db } from "@/db"
import { flowEdges, flows, projects, screens } from "@/db/schema/app"
import { getApiUser } from "@/lib/session"
import { extractLinks } from "@/lib/html/sections"
import { jsonError } from "@/lib/http/ndjson"

export async function POST(request: Request, { params }: { params: Promise<{ flowId: string }> }) {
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

  const projectScreens = await db.select().from(screens).where(eq(screens.projectId, owned.project.id))
  const bySlug = new Map(projectScreens.map((s) => [s.slug, s]))
  const existing = await db.select().from(flowEdges).where(eq(flowEdges.flowId, flowId))
  const existingKey = new Set(existing.map((e) => `${e.fromScreenId}->${e.toScreenId}:${e.hotspot ?? ""}`))

  const toInsert: (typeof flowEdges.$inferInsert)[] = []
  for (const screen of projectScreens) {
    const links = extractLinks(screen.html)
    for (const slug of links) {
      const target = bySlug.get(slug)
      if (!target || target.id === screen.id) continue
      const key = `${screen.id}->${target.id}:${slug}`
      if (existingKey.has(key)) continue
      existingKey.add(key)
      toInsert.push({
        flowId,
        fromScreenId: screen.id,
        toScreenId: target.id,
        label: slug.replace(/-/g, " "),
        hotspot: slug,
      })
    }
  }
  if (toInsert.length > 0) {
    await db.insert(flowEdges).values(toInsert)
  }
  const edges = await db.select().from(flowEdges).where(eq(flowEdges.flowId, flowId))
  return Response.json({ edges, added: toInsert.length })
}
