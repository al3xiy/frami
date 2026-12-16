import { and, eq } from "drizzle-orm"
import { z } from "zod"
import { db } from "@/db"
import { flowEdges, flowNodes, flows, projects, screens } from "@/db/schema/app"
import { getApiUser } from "@/lib/session"
import { jsonError } from "@/lib/http/ndjson"

const putSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  nodes: z
    .array(z.object({ screenId: z.string().uuid(), x: z.number(), y: z.number() }))
    .max(200),
  edges: z
    .array(
      z.object({
        fromScreenId: z.string().uuid(),
        toScreenId: z.string().uuid(),
        label: z.string().max(80).nullable().optional(),
        hotspot: z.string().max(80).nullable().optional(),
      })
    )
    .max(400),
})

async function getOwnedFlow(userId: string, flowId: string) {
  const [row] = await db
    .select({ flow: flows, project: projects })
    .from(flows)
    .innerJoin(projects, eq(flows.projectId, projects.id))
    .where(and(eq(flows.id, flowId), eq(projects.userId, userId)))
    .limit(1)
  return row ?? null
}

export async function PUT(request: Request, { params }: { params: Promise<{ flowId: string }> }) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  const { flowId } = await params
  const owned = await getOwnedFlow(user.id, flowId)
  if (!owned) return jsonError(404, "Flow not found.", "not_found")

  let json: unknown
  try {
    json = await request.json()
  } catch {
    return jsonError(400, "Invalid JSON body.")
  }
  const parsed = putSchema.safeParse(json)
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Invalid request.")

  const allowedScreens = new Set(
    (await db.select({ id: screens.id }).from(screens).where(eq(screens.projectId, owned.project.id))).map((s) => s.id)
  )
  const validNodes = parsed.data.nodes.filter((n) => allowedScreens.has(n.screenId))
  const validEdges = parsed.data.edges.filter((e) => allowedScreens.has(e.fromScreenId) && allowedScreens.has(e.toScreenId))

  await db.delete(flowEdges).where(eq(flowEdges.flowId, flowId))
  await db.delete(flowNodes).where(eq(flowNodes.flowId, flowId))
  if (validNodes.length > 0) {
    await db.insert(flowNodes).values(validNodes.map((n) => ({ flowId, screenId: n.screenId, x: n.x, y: n.y })))
  }
  if (validEdges.length > 0) {
    await db.insert(flowEdges).values(
      validEdges.map((e) => ({
        flowId,
        fromScreenId: e.fromScreenId,
        toScreenId: e.toScreenId,
        label: e.label ?? null,
        hotspot: e.hotspot ?? null,
      }))
    )
  }
  if (parsed.data.name) {
    await db.update(flows).set({ name: parsed.data.name }).where(eq(flows.id, flowId))
  }
  const [flow] = await db.select().from(flows).where(eq(flows.id, flowId)).limit(1)
  const nodes = await db.select().from(flowNodes).where(eq(flowNodes.flowId, flowId))
  const edges = await db.select().from(flowEdges).where(eq(flowEdges.flowId, flowId))
  return Response.json({ flow, nodes, edges })
}

export async function DELETE(request: Request, { params }: { params: Promise<{ flowId: string }> }) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  const { flowId } = await params
  const owned = await getOwnedFlow(user.id, flowId)
  if (!owned) return jsonError(404, "Flow not found.", "not_found")
  await db.delete(flows).where(eq(flows.id, flowId))
  return Response.json({ ok: true })
}
