import { asc, eq } from "drizzle-orm"
import { db } from "@/db"
import { comments } from "@/db/schema/app"
import { getApiUser } from "@/lib/session"
import { getOwnedScreen } from "@/lib/access"
import { jsonError } from "@/lib/http/ndjson"

export async function GET(request: Request, { params }: { params: Promise<{ screenId: string }> }) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  const { screenId } = await params
  const owned = await getOwnedScreen(user.id, screenId)
  if (!owned) return jsonError(404, "Screen not found.", "not_found")
  const rows = await db
    .select()
    .from(comments)
    .where(eq(comments.screenId, screenId))
    .orderBy(asc(comments.createdAt))
  return Response.json({
    comments: rows.map((c) => ({
      id: c.id,
      screenId: c.screenId,
      shareLinkId: c.shareLinkId,
      authorName: c.authorName,
      body: c.body,
      x: c.x,
      y: c.y,
      sectionId: c.sectionId,
      status: c.status,
      parentId: c.parentId,
      createdAt: c.createdAt.toISOString(),
    })),
  })
}
