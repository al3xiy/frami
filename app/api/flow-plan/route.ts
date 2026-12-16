import { z } from "zod"
import { getApiUser } from "@/lib/session"
import { getOwnedProject } from "@/lib/access"
import { createScreen, touchProject } from "@/lib/screens/save"
import { db } from "@/db"
import { flowEdges, flowNodes, flows, screens } from "@/db/schema/app"
import { eq } from "drizzle-orm"
import { generateTextWithFallback, friendlyAiError, AllModelsFailedError } from "@/lib/ai/fallback"
import { roleAvailable } from "@/lib/ai/role-check"
import { ensureAutoConfigured } from "@/lib/ai/auto"
import { buildPlannerPrompt, JSON_ONLY_PLANNER_SYSTEM, PLANNER_SYSTEM } from "@/lib/ai/prompts"
import { extractJsonObject } from "@/lib/ai/json"
import { flowPlanSchema, type FlowPlan } from "@/lib/flows/schema"
import { jsonError } from "@/lib/http/ndjson"
import { uniqueScreenSlug } from "@/lib/screens/save"

export const runtime = "nodejs"
export const maxDuration = 60

const bodySchema = z.object({
  projectId: z.string().uuid(),
  workflow: z.string().trim().min(4).max(2000),
  flowName: z.string().trim().min(1).max(80).optional(),
})

function parsePlan(text: string): FlowPlan {
  const raw = extractJsonObject(text)
  return flowPlanSchema.parse(raw)
}

export async function POST(request: Request) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Sign in to plan flows.", "unauthorized")

  let json: unknown
  try {
    json = await request.json()
  } catch {
    return jsonError(400, "Invalid JSON body.")
  }
  const parsed = bodySchema.safeParse(json)
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Invalid request.", "invalid_request")

  const project = await getOwnedProject(user.id, parsed.data.projectId)
  if (!project) return jsonError(404, "Project not found.", "not_found")

  try {
    await ensureAutoConfigured(user.id)
  } catch (err) {
    const friendly = friendlyAiError(err)
    return jsonError(friendly.status, friendly.message, friendly.code)
  }
  if (!(await roleAvailable(user.id, "planner"))) {
    return jsonError(409, "No planner or generator model is available. Refresh models in Settings → Models.", "no_model_configured")
  }

  const prompt = buildPlannerPrompt({
    projectName: project.name,
    projectDescription: project.description,
    workflow: parsed.data.workflow,
  })

  let plan: FlowPlan
  let plannerModel = ""
  try {
    const first = await generateTextWithFallback({
      userId: user.id,
      role: "planner",
      kind: "flow_plan",
      system: PLANNER_SYSTEM,
      prompt,
      maxOutputTokens: 1800,
      validateText: (text) => {
        try {
          parsePlan(text)
          return null
        } catch {
          return "Response was not valid flow-plan JSON"
        }
      },
    })
    plannerModel = first.modelId
    plan = parsePlan(first.text)
  } catch (err) {
    if (err instanceof AllModelsFailedError && err.rateLimited) {
      const friendly = friendlyAiError(err)
      return jsonError(friendly.status, friendly.message, friendly.code)
    }
    // Retry once with the strict JSON-only prompt / fallback chain.
    try {
      const second = await generateTextWithFallback({
        userId: user.id,
        role: "planner",
        kind: "flow_plan_retry",
        system: JSON_ONLY_PLANNER_SYSTEM,
        prompt: `${prompt}\n\nReturn ONLY the JSON object.`,
        maxOutputTokens: 1800,
        validateText: (text) => {
          try {
            parsePlan(text)
            return null
          } catch {
            return "Response was not valid flow-plan JSON"
          }
        },
      })
      plannerModel = second.modelId
      plan = parsePlan(second.text)
    } catch (retryErr) {
      const friendly = friendlyAiError(retryErr)
      return jsonError(friendly.status, friendly.message, friendly.code)
    }
  }

  // Persist the screens and flow.
  const createdScreens: { id: string; name: string; slug: string; purpose: string; keySections: string[]; index: number }[] = []
  const slugToId = new Map<string, string>()
  const existingSlugs = new Set(
    (await db.select({ slug: screens.slug }).from(screens).where(eq(screens.projectId, project.id))).map((s) => s.slug)
  )

  let nextPosition = existingSlugs.size
  for (let i = 0; i < plan.screens.length; i++) {
    const planned = plan.screens[i]
    let slug = planned.slug
    if (!slug || existingSlugs.has(slug)) {
      slug = await uniqueScreenSlug(project.id, planned.slug || planned.name)
    }
    existingSlugs.add(slug)
    const screen = await createScreen({
      projectId: project.id,
      name: planned.name,
      slug,
      device: "desktop",
      position: nextPosition++,
    })
    slugToId.set(planned.slug, screen.id)
    createdScreens.push({
      id: screen.id,
      name: screen.name,
      slug: screen.slug,
      purpose: planned.purpose,
      keySections: planned.keySections,
      index: i,
    })
  }

  const [flow] = await db
    .insert(flows)
    .values({ projectId: project.id, name: parsed.data.flowName || "Main flow" })
    .returning()

  if (createdScreens.length > 0) {
    await db.insert(flowNodes).values(
      createdScreens.map((s) => ({
        flowId: flow.id,
        screenId: s.id,
        x: (s.index % 3) * 330,
        y: Math.floor(s.index / 3) * 280,
      }))
    )
  }

  const edgeRows = plan.edges
    .map((edge) => {
      const fromScreenId = slugToId.get(edge.from)
      const toScreenId = slugToId.get(edge.to)
      if (!fromScreenId || !toScreenId) return null
      return {
        flowId: flow.id,
        fromScreenId,
        toScreenId,
        label: edge.label || null,
        hotspot: null,
      }
    })
    .filter((e): e is NonNullable<typeof e> => Boolean(e))

  // Also connect consecutive screens if the model returned no edges.
  if (edgeRows.length === 0 && createdScreens.length > 1) {
    for (let i = 0; i < createdScreens.length - 1; i++) {
      edgeRows.push({
        flowId: flow.id,
        fromScreenId: createdScreens[i].id,
        toScreenId: createdScreens[i + 1].id,
        label: "Continue",
        hotspot: null,
      })
    }
  }
  if (edgeRows.length > 0) {
    await db.insert(flowEdges).values(edgeRows)
  }
  await touchProject(project.id)

  return Response.json({
    plan,
    flowId: flow.id,
    flowName: flow.name,
    plannerModel,
    screens: createdScreens,
  })
}
