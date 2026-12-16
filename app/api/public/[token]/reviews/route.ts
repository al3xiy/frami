import { eq } from "drizzle-orm"
import { z } from "zod"
import { db } from "@/db"
import { screens, screenReviews } from "@/db/schema/app"
import { getRequestCookieUnlocked, getValidShare } from "@/lib/share/access"
import { hashIp } from "@/lib/share/password"
import { checkRateLimit } from "@/lib/limits"
import { MAX_AUTHOR_NAME_LENGTH } from "@/config/app"

export const runtime = "nodejs"

const postSchema = z.object({
  screenId: z.string().uuid(),
  authorName: z.string().trim().min(1).max(MAX_AUTHOR_NAME_LENGTH),
  decision: z.enum(["approved", "changes_requested"]),
  note: z.string().trim().max(2000).optional().nullable(),
})

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const valid = await getValidShare(token)
  if (!valid) return Response.json({ error: "This link is no longer available." }, { status: 404 })
  const { link, project } = valid
  if (!getRequestCookieUnlocked(request, token, link)) {
    return Response.json({ error: "Password required." }, { status: 403 })
  }

  let json: unknown
  try {
    json = await request.json()
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 })
  }
  const parsed = postSchema.safeParse(json)
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid review." }, { status: 400 })
  }
  const input = parsed.data

  const [screen] = await db
    .select()
    .from(screens)
    .where(eq(screens.id, input.screenId))
    .limit(1)
  if (!screen || screen.projectId !== project.id) {
    return Response.json({ error: "Screen not available." }, { status: 404 })
  }
  if (link.scope === "screen" && link.screenId && screen.id !== link.screenId) {
    return Response.json({ error: "Screen not available." }, { status: 403 })
  }

  if (!checkRateLimit(`review:${link.id}:${hashIp(request)}`, 30, 10 * 60 * 1000)) {
    return Response.json({ error: "Too many review actions. Try again shortly." }, { status: 429 })
  }

  const [review] = await db
    .insert(screenReviews)
    .values({
      screenId: input.screenId,
      shareLinkId: link.id,
      authorName: input.authorName,
      decision: input.decision,
      note: input.note || null,
    })
    .returning()
  return Response.json({ review })
}
