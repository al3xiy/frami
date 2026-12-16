import { eq } from "drizzle-orm"
import { cookies } from "next/headers"
import { db } from "@/db"
import { shareLinks, screens, comments, screenReviews, projects } from "@/db/schema/app"
import {
  parseCookies,
  unlockCookieName,
  verifyUnlockCookieValue,
} from "./password"

export type PublicShare = {
  link: typeof shareLinks.$inferSelect
  project: typeof projects.$inferSelect
  screens: (typeof screens.$inferSelect)[]
}

export async function getValidShare(token: string): Promise<{
  link: typeof shareLinks.$inferSelect
  project: typeof projects.$inferSelect
} | null> {
  if (!token || token.length < 16) return null
  const [row] = await db
    .select({ link: shareLinks, project: projects })
    .from(shareLinks)
    .innerJoin(projects, eq(shareLinks.projectId, projects.id))
    .where(eq(shareLinks.token, token))
    .limit(1)
  if (!row) return null
  if (row.link.revokedAt) return null
  if (row.link.expiresAt && row.link.expiresAt.getTime() < Date.now()) return null
  return row
}

export function isShareUnlocked(link: typeof shareLinks.$inferSelect, token: string, cookieValue: string | undefined | null) {
  if (!link.passwordHash) return true
  return verifyUnlockCookieValue(token, cookieValue)
}

export async function getCookieUnlocked(token: string, link: typeof shareLinks.$inferSelect) {
  if (!link.passwordHash) return true
  const store = await cookies()
  const value = store.get(unlockCookieName(token))?.value
  return verifyUnlockCookieValue(token, value)
}

export function getRequestCookieUnlocked(request: Request, token: string, link: typeof shareLinks.$inferSelect) {
  if (!link.passwordHash) return true
  const cookiesMap = parseCookies(request.headers.get("cookie"))
  return verifyUnlockCookieValue(token, cookiesMap[unlockCookieName(token)])
}

export async function loadPublicShareData(token: string) {
  const valid = await getValidShare(token)
  if (!valid) return { status: "invalid" as const }
  const { link, project } = valid
  const unlocked = await getCookieUnlocked(token, link)
  if (!unlocked) return { status: "locked" as const, link, project }

  const projectScreens = await db
    .select()
    .from(screens)
    .where(eq(screens.projectId, project.id))
    .orderBy(screens.position)
  const visibleScreens =
    link.scope === "screen" && link.screenId
      ? projectScreens.filter((s) => s.id === link.screenId)
      : projectScreens

  const screenIds = visibleScreens.map((s) => s.id)
  let commentsRows: (typeof comments.$inferSelect)[] = []
  let reviewsRows: (typeof screenReviews.$inferSelect)[] = []
  if (screenIds.length > 0) {
    const allComments = await db.select().from(comments).where(eq(comments.shareLinkId, link.id))
    commentsRows = allComments.filter((c) => screenIds.includes(c.screenId))
    const allReviews = await db.select().from(screenReviews).where(eq(screenReviews.shareLinkId, link.id))
    reviewsRows = allReviews.filter((r) => screenIds.includes(r.screenId))
  }

  return {
    status: "ok" as const,
    link,
    project,
    screens: visibleScreens,
    comments: commentsRows,
    reviews: reviewsRows,
  }
}
