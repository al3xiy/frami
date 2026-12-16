import { and, eq } from "drizzle-orm"
import { db } from "@/db"
import { projects, screens } from "@/db/schema/app"

export async function getOwnedProject(userId: string, projectId: string) {
  const [project] = await db
    .select()
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .limit(1)
  return project ?? null
}

export async function getOwnedScreen(userId: string, screenId: string) {
  const rows = await db
    .select({ screen: screens, project: projects })
    .from(screens)
    .innerJoin(projects, eq(screens.projectId, projects.id))
    .where(and(eq(screens.id, screenId), eq(projects.userId, userId)))
    .limit(1)
  return rows[0] ?? null
}

export async function getOwnedScreenWithProject(userId: string, projectId: string, screenId: string) {
  const rows = await db
    .select({ screen: screens, project: projects })
    .from(screens)
    .innerJoin(projects, eq(screens.projectId, projects.id))
    .where(and(eq(screens.id, screenId), eq(screens.projectId, projectId), eq(projects.userId, userId)))
    .limit(1)
  return rows[0] ?? null
}
