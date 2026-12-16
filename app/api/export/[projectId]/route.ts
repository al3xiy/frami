import { asc, eq } from "drizzle-orm"
import { db } from "@/db"
import { flowEdges, flows, screens } from "@/db/schema/app"
import { getApiUser } from "@/lib/session"
import { getOwnedProject } from "@/lib/access"
import { buildExportZip } from "@/lib/export/export"
import { generateTextWithFallback, friendlyAiError } from "@/lib/ai/fallback"
import { ensureAutoConfigured } from "@/lib/ai/auto"
import { buildSpecMessages } from "@/lib/ai/prompts"
import { parseDesignSystem } from "@/lib/design/presets"
import { scanSections } from "@/lib/html/sections"
import { jsonError } from "@/lib/http/ndjson"

export const runtime = "nodejs"
export const maxDuration = 120

function safeFilename(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "project"
}

export async function GET(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  const { projectId } = await params
  const project = await getOwnedProject(user.id, projectId)
  if (!project) return jsonError(404, "Project not found.", "not_found")

  const format = new URL(request.url).searchParams.get("format") || "zip"
  const projectScreens = await db
    .select()
    .from(screens)
    .where(eq(screens.projectId, projectId))
    .orderBy(asc(screens.position), asc(screens.createdAt))

  if (format === "spec") {
    if (projectScreens.length === 0) {
      return jsonError(400, "Add at least one screen before generating a handoff spec.", "no_screens")
    }
    const flowRows = await db.select().from(flows).where(eq(flows.projectId, projectId))
    const byId = new Map(projectScreens.map((s) => [s.id, s]))
    const flowsPayload = []
    for (const flow of flowRows) {
      const edges = await db.select().from(flowEdges).where(eq(flowEdges.flowId, flow.id))
      flowsPayload.push({
        name: flow.name,
        edges: edges.map((e) => ({
          from: byId.get(e.fromScreenId)?.slug ?? e.fromScreenId,
          to: byId.get(e.toScreenId)?.slug ?? e.toScreenId,
          label: e.label,
        })),
      })
    }
    const messages = buildSpecMessages({
      projectName: project.name,
      projectDescription: project.description,
      designSystem: parseDesignSystem(project.designSystem),
      fidelity: project.fidelity,
      screens: projectScreens.map((s) => ({
        name: s.name,
        slug: s.slug,
        device: s.device,
        sections: scanSections(s.html).map((section) => ({ id: section.id, html: section.html })),
      })),
      flows: flowsPayload,
    })
    try {
      await ensureAutoConfigured(user.id)
      const result = await generateTextWithFallback({
        userId: user.id,
        role: "spec",
        kind: "handoff_spec",
        system: messages.system,
        prompt: messages.prompt,
        maxOutputTokens: 6000,
      })
      return Response.json({ markdown: result.text, model: result.modelId })
    } catch (err) {
      const friendly = friendlyAiError(err)
      return jsonError(friendly.status, friendly.message, friendly.code)
    }
  }

  const zip = buildExportZip(
    {
      name: project.name,
      description: project.description,
      designSystem: project.designSystem,
      fidelity: project.fidelity,
    },
    projectScreens.map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      html: s.html,
      css: s.css,
      device: s.device,
    }))
  )
  const filename = `${safeFilename(project.name)}-export.zip`
  const body = zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.byteLength) as ArrayBuffer
  return new Response(body, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  })
}
