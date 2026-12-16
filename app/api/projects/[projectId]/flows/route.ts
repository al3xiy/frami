import { z } from "zod"
import { asc, eq } from "drizzle-orm"
import { db } from "@/db"
import { flowEdges, flowNodes, flows, screens } from "@/db/schema/app"
import { getApiUser } from "@/lib/session"
import { getOwnedProject } from "@/lib/access"
import { jsonError } from "@/lib/http/ndjson"

const postSchema = z.object({ name: z.string().trim().min(1).max(80).optional() })

export async function GET(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  const { projectId } = await params
  const project = await getOwnedProject(user.id, projectId)
  if (!project) return jsonError(404, "Project not found.", "not_found")
  const flowRows = await db.select().from(flows).where(eq(flows.projectId, projectId)).orderBy(asc(flows.createdAt))
  const result = []
  for (const flow of flowRows) {
    const nodes = await db.select().from(flowNodes).where(eq(flowNodes.flowId, flow.id))
    const edges = await db.select().from(flowEdges).where(eq(flowEdges.flowId, flow.id))
    result.push({ flow, nodes, edges })
  }
  return Response.json({ flows: result })
}

export async function POST(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  const { projectId } = await params
  const project = await getOwnedProject(user.id, projectId)
  if (!project) return jsonError(404, "Project not found.", "not_found")

  let body: unknown = {}
  try {
    body = await request.json()
  } catch {
    body = {}
  }
  const parsed = postSchema.safeParse(body)
  const name = parsed.success && parsed.data.name ? parsed.data.name : "Main flow"

  const [flow] = await db.insert(flows).values({ projectId, name }).returning()
  const projectScreens = await db
    .select()
    .from(screens)
    .where(eq(screens.projectId, projectId))
    .orderBy(asc(screens.position), asc(screens.createdAt))

  if (projectScreens.length > 0) {
    await db.insert(flowNodes).values(
      projectScreens.map((screen, i) => ({
        flowId: flow.id,
        screenId: screen.id,
        x: (i % 3) * 330,
        y: Math.floor(i / 3) * 280,
      }))
    )
  }
  const nodes = await db.select().from(flowNodes).where(eq(flowNodes.flowId, flow.id))
  return Response.json({ flow, nodes, edges: [] })
}
