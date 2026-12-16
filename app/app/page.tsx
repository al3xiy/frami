import { and, asc, desc, eq, inArray, sql } from "drizzle-orm"
import { db } from "@/db"
import { comments, projects, screens } from "@/db/schema/app"
import { requireUser } from "@/lib/session"
import { parseDesignSystem } from "@/lib/design/presets"
import { Dashboard, type DashboardProject } from "@/components/app/Dashboard"

export const metadata = { title: "Projects" }

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>
}) {
  const user = await requireUser()
  const params = await searchParams
  const projectRows = await db
    .select()
    .from(projects)
    .where(eq(projects.userId, user.id))
    .orderBy(desc(projects.updatedAt))

  const projectIds = projectRows.map((p) => p.id)
  const screenRows =
    projectIds.length > 0
      ? await db
          .select()
          .from(screens)
          .where(inArray(screens.projectId, projectIds))
          .orderBy(asc(screens.position), asc(screens.createdAt))
      : []
  const screenIds = screenRows.map((s) => s.id)
  const commentCounts =
    screenIds.length > 0
      ? await db
          .select({ screenId: comments.screenId, count: sql<number>`count(*)::int` })
          .from(comments)
          .where(and(inArray(comments.screenId, screenIds), eq(comments.status, "open")))
          .groupBy(comments.screenId)
      : []
  const countByScreen = new Map(commentCounts.map((c) => [c.screenId, c.count]))

  const items: DashboardProject[] = projectRows.map((project) => {
    const projectScreens = screenRows.filter((s) => s.projectId === project.id)
    const first = projectScreens[0]
    const pendingComments = projectScreens.reduce((sum, s) => sum + (countByScreen.get(s.id) ?? 0), 0)
    return {
      id: project.id,
      name: project.name,
      description: project.description,
      fidelity: project.fidelity,
      designSystem: parseDesignSystem(project.designSystem),
      updatedAt: project.updatedAt.toISOString(),
      screenCount: projectScreens.length,
      pendingComments,
      firstScreen: first ? { id: first.id, name: first.name, html: first.html, css: first.css } : null,
    }
  })

  return <Dashboard projects={items} initialCreateOpen={params.new === "project"} />
}
