import { nanoid } from "nanoid"
import { z } from "zod"
import { desc, eq } from "drizzle-orm"
import { db } from "@/db"
import { shareLinks, screens } from "@/db/schema/app"
import { getApiUser } from "@/lib/session"
import { getOwnedProject } from "@/lib/access"
import { hashPassword } from "@/lib/share/password"
import { jsonError } from "@/lib/http/ndjson"

const postSchema = z.object({
  scope: z.enum(["project", "screen"]).default("project"),
  screenId: z.string().uuid().nullable().optional(),
  password: z.string().max(128).optional().nullable(),
  expiresAt: z.string().datetime().nullable().optional(),
  allowComments: z.boolean().optional().default(true),
})

export async function GET(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  const { projectId } = await params
  const project = await getOwnedProject(user.id, projectId)
  if (!project) return jsonError(404, "Project not found.", "not_found")
  const links = await db
    .select()
    .from(shareLinks)
    .where(eq(shareLinks.projectId, projectId))
    .orderBy(desc(shareLinks.createdAt))
  return Response.json({
    links: links.map((l) => ({ ...l, passwordHash: undefined })),
  })
}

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
  const input = parsed.data

  if (input.scope === "screen") {
    if (!input.screenId) return jsonError(400, "Choose a screen to share.")
    const [screen] = await db
      .select()
      .from(screens)
      .where(eq(screens.id, input.screenId))
      .limit(1)
    if (!screen || screen.projectId !== projectId) return jsonError(404, "Screen not found.", "not_found")
  }

  const token = nanoid(32)
  const [link] = await db
    .insert(shareLinks)
    .values({
      projectId,
      token,
      scope: input.scope,
      screenId: input.scope === "screen" ? (input.screenId ?? null) : null,
      passwordHash: input.password ? hashPassword(input.password) : null,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      allowComments: input.allowComments,
    })
    .returning()
  return Response.json({ link: { ...link, passwordHash: undefined } })
}
