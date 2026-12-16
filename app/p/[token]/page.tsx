import type { Metadata } from "next"
import { APP_NAME } from "@/config/app"
import { loadPublicShareData } from "@/lib/share/access"
import { parseDesignSystem } from "@/lib/design/presets"
import { PublicPasswordForm } from "@/components/share/PublicPasswordForm"
import { PublicViewer } from "@/components/share/PublicViewer"

export const metadata: Metadata = {
  title: "Client preview",
  robots: { index: false, follow: false },
}

export const dynamic = "force-dynamic"

export default async function PublicSharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const data = await loadPublicShareData(token)

  if (data.status === "invalid") {
    return (
      <main className="flex min-h-svh flex-col items-center justify-center bg-background px-6 py-16 text-center">
        <span className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">{APP_NAME}</span>
        <h1 className="mt-6 max-w-lg font-display text-[42px] leading-[1.08] font-light">
          This preview link is no longer available.
        </h1>
        <p className="mt-4 max-w-md text-[14px] text-muted-foreground">
          It may have been revoked, expired or mistyped. Ask for a fresh link from the project owner.
        </p>
      </main>
    )
  }

  if (data.status === "locked") {
    return <PublicPasswordForm token={token} />
  }

  return (
    <PublicViewer
      token={token}
      project={{
        name: data.project.name,
        description: data.project.description,
        designSystem: parseDesignSystem(data.project.designSystem),
        fidelity: data.project.fidelity,
      }}
      screens={data.screens.map((s) => ({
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
      initialComments={data.comments.map((c) => ({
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
      initialReviews={data.reviews.map((r) => ({
        id: r.id,
        screenId: r.screenId,
        shareLinkId: r.shareLinkId,
        authorName: r.authorName,
        decision: r.decision,
        note: r.note,
        createdAt: r.createdAt.toISOString(),
      }))}
      link={{ scope: data.link.scope, allowComments: data.link.allowComments }}
    />
  )
}
