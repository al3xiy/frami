import { and, eq } from "drizzle-orm"
import { z } from "zod"
import { db } from "@/db"
import { comments, projects, screens } from "@/db/schema/app"
import { getApiUser } from "@/lib/session"
import { MAX_COMMENT_LENGTH } from "@/config/app"
import { jsonError } from "@/lib/http/ndjson"

const bodySchema = z.object({
  action: z.enum(["resolve", "reopen", "reply"]),
  body: z.string().trim().max(MAX_COMMENT_LENGTH).optional(),
  authorName: z.string().trim().max(80).optional(),
})

export async function PATCH(request: Request, { params }: { params: Promise<{ commentId: string }> }) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  const { commentId } = await params

  const [owned] = await db
    .select({ comment: comments })
    .from(comments)
    .innerJoin(screens, eq(comments.screenId, screens.id))
    .innerJoin(projects, eq(screens.projectId, projects.id))
    .where(and(eq(comments.id, commentId), eq(projects.userId, user.id)))
    .limit(1)
  if (!owned) return jsonError(404, "Comment not found.", "not_found")

  let json: unknown
  try {
    json = await request.json()
  } catch {
    return jsonError(400, "Invalid JSON body.")
  }
  const parsed = bodySchema.safeParse(json)
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Invalid request.")

  if (parsed.data.action === "resolve" || parsed.data.action === "reopen") {
    const [updated] = await db
      .update(comments)
      .set({ status: parsed.data.action === "resolve" ? "resolved" : "open" })
      .where(eq(comments.id, commentId))
      .returning()
    return Response.json({ comment: updated })
  }

  const body = parsed.data.body?.trim()
  if (!body) return jsonError(400, "Reply cannot be empty.")
  const [reply] = await db
    .insert(comments)
    .values({
      screenId: owned.comment.screenId,
      shareLinkId: owned.comment.shareLinkId,
      authorName: parsed.data.authorName?.trim() || user.name || "Owner",
      body,
      status: "open",
      parentId: owned.comment.id,
    })
    .returning()
  return Response.json({ comment: reply })
}
