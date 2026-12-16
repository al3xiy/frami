import { asc, desc, eq, inArray } from "drizzle-orm"
import { notFound } from "next/navigation"
import { db } from "@/db"
import { comments, flowEdges, flowNodes, flows, screenReviews, screens, shareLinks } from "@/db/schema/app"
import { requireUser } from "@/lib/session"
import { getOwnedProject } from "@/lib/access"
import { parseDesignSystem } from "@/lib/design/presets"
import { roleAvailable } from "@/lib/ai/role-check"
import { ProjectOverview } from "@/components/project/ProjectOverview"
import type { CommentItem, FlowItem, ReviewItem, ScreenItem, ShareLinkItem } from "@/components/project/types"

export default async function ProjectOverviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>
  searchParams: Promise<{ tab?: string; new?: string }>
}) {
  const user = await requireUser()
  const { projectId } = await params
  const query = await searchParams
  const project = await getOwnedProject(user.id, projectId)
  if (!project) notFound()

  const screenRows = await db
    .select()
    .from(screens)
    .where(eq(screens.projectId, projectId))
    .orderBy(asc(screens.position), asc(screens.createdAt))

  const flowRows = await db.select().from(flows).where(eq(flows.projectId, projectId)).orderBy(asc(flows.createdAt))
  const flowItems: FlowItem[] = []
  for (const flow of flowRows) {
    const nodes = await db.select().from(flowNodes).where(eq(flowNodes.flowId, flow.id))
    const edges = await db.select().from(flowEdges).where(eq(flowEdges.flowId, flow.id))
    flowItems.push({
      id: flow.id,
      name: flow.name,
      createdAt: flow.createdAt.toISOString(),
      nodes: nodes.map((n) => ({ id: n.id, screenId: n.screenId, x: n.x, y: n.y })),
      edges: edges.map((e) => ({
        id: e.id,
        fromScreenId: e.fromScreenId,
        toScreenId: e.toScreenId,
        label: e.label,
        hotspot: e.hotspot,
      })),
    })
  }

  const linkRows = await db
    .select()
    .from(shareLinks)
    .where(eq(shareLinks.projectId, projectId))
    .orderBy(desc(shareLinks.createdAt))
  const linkItems: ShareLinkItem[] = linkRows.map((l) => ({
    id: l.id,
    token: l.token,
    scope: l.scope,
    screenId: l.screenId,
    hasPassword: Boolean(l.passwordHash),
    expiresAt: l.expiresAt ? l.expiresAt.toISOString() : null,
    allowComments: l.allowComments,
    revokedAt: l.revokedAt ? l.revokedAt.toISOString() : null,
    createdAt: l.createdAt.toISOString(),
  }))

  const screenIds = screenRows.map((s) => s.id)
  const commentRows =
    screenIds.length > 0
      ? await db
          .select()
          .from(comments)
          .where(inArray(comments.screenId, screenIds))
          .orderBy(asc(comments.createdAt))
      : []
  const commentItems: CommentItem[] = commentRows.map((c) => ({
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
  }))
  const reviewRows =
    screenIds.length > 0
      ? await db
          .select()
          .from(screenReviews)
          .where(inArray(screenReviews.screenId, screenIds))
          .orderBy(asc(screenReviews.createdAt))
      : []
  const reviewItems: ReviewItem[] = reviewRows.map((r) => ({
    id: r.id,
    screenId: r.screenId,
    shareLinkId: r.shareLinkId,
    authorName: r.authorName,
    decision: r.decision,
    note: r.note,
    createdAt: r.createdAt.toISOString(),
  }))

  const screenItems: ScreenItem[] = screenRows.map((s) => ({
    id: s.id,
    projectId: s.projectId,
    name: s.name,
    slug: s.slug,
    device: s.device,
    html: s.html,
    css: s.css,
    position: s.position,
    updatedAt: s.updatedAt.toISOString(),
  }))

  const validTab = ["screens", "flows", "design", "share", "export"].includes(query.tab ?? "")
    ? (query.tab as string)
    : "screens"

  return (
    <ProjectOverview
      project={{
        id: project.id,
        name: project.name,
        description: project.description,
        designSystem: parseDesignSystem(project.designSystem),
        fidelity: project.fidelity,
        createdAt: project.createdAt.toISOString(),
        updatedAt: project.updatedAt.toISOString(),
      }}
      screens={screenItems}
      flows={flowItems}
      shareLinks={linkItems}
      comments={commentItems}
      reviews={reviewItems}
      initialTab={validTab}
      initialNewScreen={query.new === "screen"}
      hasGenerator={await roleAvailable(user.id, "generator")}
    />
  )
}
