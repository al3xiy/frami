import { asc, eq } from "drizzle-orm"
import { notFound } from "next/navigation"
import { db } from "@/db"
import { comments, screens } from "@/db/schema/app"
import { requireUser } from "@/lib/session"
import { getOwnedScreenWithProject } from "@/lib/access"
import { parseDesignSystem } from "@/lib/design/presets"
import { listVersionsForScreen } from "@/lib/screens/save"
import { roleAvailable } from "@/lib/ai/role-check"
import { EditorWorkspace } from "@/components/editor/EditorWorkspace"

export default async function EditorPage({
  params,
}: {
  params: Promise<{ projectId: string; screenId: string }>
}) {
  const user = await requireUser()
  const { projectId, screenId } = await params
  const owned = await getOwnedScreenWithProject(user.id, projectId, screenId)
  if (!owned) notFound()
  const { screen, project } = owned

  const projectScreens = await db
    .select()
    .from(screens)
    .where(eq(screens.projectId, projectId))
    .orderBy(asc(screens.position), asc(screens.createdAt))
  const versions = await listVersionsForScreen(screenId)
  const commentRows = await db
    .select()
    .from(comments)
    .where(eq(comments.screenId, screenId))
    .orderBy(asc(comments.createdAt))
  const hasGenerator = await roleAvailable(user.id, "generator")

  return (
    <EditorWorkspace
      key={screen.id}
      project={{
        id: project.id,
        name: project.name,
        description: project.description,
        designSystem: parseDesignSystem(project.designSystem),
        fidelity: project.fidelity,
      }}
      screen={{
        id: screen.id,
        name: screen.name,
        slug: screen.slug,
        device: screen.device,
        html: screen.html,
        css: screen.css,
      }}
      initialScreens={projectScreens.map((s) => ({
        id: s.id,
        projectId: s.projectId,
        name: s.name,
        slug: s.slug,
        device: s.device,
        html: s.html,
        css: s.css,
        position: s.position,
        updatedAt: s.updatedAt.toISOString(),
      }))}
      initialVersions={versions.map((v) => ({
        id: v.id,
        screenId: v.screenId,
        html: v.html,
        css: v.css,
        prompt: v.prompt,
        kind: v.kind,
        model: v.model,
        createdAt: v.createdAt.toISOString(),
      }))}
      initialComments={commentRows.map((c) => ({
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
      }))}
      hasGenerator={hasGenerator}
    />
  )
}
