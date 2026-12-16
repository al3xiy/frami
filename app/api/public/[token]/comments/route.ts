import { and, asc, eq } from "drizzle-orm"
import { z } from "zod"
import { db } from "@/db"
import { comments, screens } from "@/db/schema/app"
import { getRequestCookieUnlocked, getValidShare } from "@/lib/share/access"
import { hashIp } from "@/lib/share/password"
import { checkRateLimit } from "@/lib/limits"
import { MAX_AUTHOR_NAME_LENGTH, MAX_COMMENT_LENGTH } from "@/config/app"

export const runtime = "nodejs"

const postSchema = z.object({
  screenId: z.string().uuid(),
  authorName: z.string().trim().min(1).max(MAX_AUTHOR_NAME_LENGTH),
  body: z.string().trim().min(1).max(MAX_COMMENT_LENGTH),
  x: z.number().min(0).max(1).nullable().optional(),
  y: z.number().min(0).max(1).nullable().optional(),
  sectionId: z.string().max(80).nullable().optional(),
  parentId: z.string().uuid().nullable().optional(),
  website: z.string().max(200).optional(),
})

function stripComment(c: typeof comments.$inferSelect) {
  return {
    id: c.id,
    screenId: c.screenId,
    authorName: c.authorName,
    body: c.body,
    x: c.x,
    y: c.y,
    sectionId: c.sectionId,
    status: c.status,
    parentId: c.parentId,
    createdAt: c.createdAt,
  }
}

async function accessibleScreenIds(projectId: string, scope: string, screenId: string | null) {
  const rows = await db.select({ id: screens.id }).from(screens).where(eq(screens.projectId, projectId))
  let ids = rows.map((r) => r.id)
  if (scope === "screen" && screenId) ids = ids.filter((id) => id === screenId)
  return new Set(ids)
}

export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const valid = await getValidShare(token)
  if (!valid) return Response.json({ error: "Link not found." }, { status: 404 })
  const { link, project } = valid
  if (!getRequestCookieUnlocked(request, token, link)) {
    return Response.json({ error: "Password required." }, { status: 403 })
  }
  const url = new URL(request.url)
  const screenId = url.searchParams.get("screenId")
  const allowed = await accessibleScreenIds(project.id, link.scope, link.screenId)
  let screenFilter = screenId
  if (screenFilter && !allowed.has(screenFilter)) {
    return Response.json({ error: "Screen not available." }, { status: 403 })
  }
  if (!screenFilter) {
    const [first] = await db.select({ id: screens.id }).from(screens).where(eq(screens.projectId, project.id)).limit(1)
    screenFilter = first?.id ?? null
  }
  if (!screenFilter) return Response.json({ comments: [] })
  const rows = await db
    .select()
    .from(comments)
    .where(and(eq(comments.shareLinkId, link.id), eq(comments.screenId, screenFilter)))
    .orderBy(asc(comments.createdAt))
  return Response.json({ comments: rows.map(stripComment) })
}

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const valid = await getValidShare(token)
  if (!valid) return Response.json({ error: "This link is no longer available." }, { status: 404 })
  const { link, project } = valid
  if (!getRequestCookieUnlocked(request, token, link)) {
    return Response.json({ error: "Password required." }, { status: 403 })
  }
  if (!link.allowComments) {
    return Response.json({ error: "Comments are turned off for this link." }, { status: 403 })
  }

  let json: unknown
  try {
    json = await request.json()
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 })
  }
  const parsed = postSchema.safeParse(json)
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid comment." }, { status: 400 })
  }
  const input = parsed.data

  // Honeypot: silently accept and discard bot submissions.
  if (input.website && input.website.trim()) {
    return Response.json({ comment: null })
  }

  const allowed = await accessibleScreenIds(project.id, link.scope, link.screenId)
  if (!allowed.has(input.screenId)) {
    return Response.json({ error: "Screen not available." }, { status: 403 })
  }

  if (input.parentId) {
    const [parent] = await db
      .select()
      .from(comments)
      .where(and(eq(comments.id, input.parentId), eq(comments.shareLinkId, link.id)))
      .limit(1)
    if (!parent || parent.screenId !== input.screenId) {
      return Response.json({ error: "Parent comment not found." }, { status: 404 })
    }
  }

  const ipHash = hashIp(request)
  if (
    !checkRateLimit(`comment:${link.id}:${ipHash}`, 20, 10 * 60 * 1000) ||
    !checkRateLimit(`comment-link:${link.id}`, 120, 10 * 60 * 1000)
  ) {
    return Response.json({ error: "Too many comments. Please wait a little before posting again." }, { status: 429 })
  }

  const [comment] = await db
    .insert(comments)
    .values({
      screenId: input.screenId,
      shareLinkId: link.id,
      authorName: input.authorName,
      body: input.body,
      x: input.x ?? null,
      y: input.y ?? null,
      sectionId: input.sectionId || null,
      parentId: input.parentId ?? null,
      ipHash,
    })
    .returning()
  return Response.json({ comment: stripComment(comment) })
}

export const dynamic = "force-dynamic"
