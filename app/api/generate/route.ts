import { z } from "zod"
import { getApiUser } from "@/lib/session"
import { getOwnedProject, getOwnedScreenWithProject } from "@/lib/access"
import { createScreen, saveScreenVersion, touchProject } from "@/lib/screens/save"
import { getActiveRoleChain } from "@/lib/ai/models"
import { streamTextWithFallback } from "@/lib/ai/fallback"
import { buildGenerateMessages } from "@/lib/ai/prompts"
import { sanitizeFullScreen } from "@/lib/html/sanitize"
import { hasSections } from "@/lib/html/sections"
import { parseDesignSystem } from "@/lib/design/presets"
import { MAX_OUTPUT_TOKENS, MAX_PROMPT_LENGTH } from "@/config/app"
import { acquireInFlight, getDailyGenerationLimit, getDailyUsage, incrementDailyUsage, releaseInFlight } from "@/lib/limits"
import { jsonError, ndjsonResponse } from "@/lib/http/ndjson"

export const runtime = "nodejs"
export const maxDuration = 120

const bodySchema = z.object({
  projectId: z.string().uuid(),
  screenId: z.string().uuid().optional(),
  prompt: z.string().trim().min(2).max(MAX_PROMPT_LENGTH),
  name: z.string().trim().min(1).max(80).optional(),
  device: z.enum(["desktop", "tablet", "mobile"]).optional(),
})

export async function POST(request: Request) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Sign in to generate screens.", "unauthorized")

  let json: unknown
  try {
    json = await request.json()
  } catch {
    return jsonError(400, "Invalid JSON body.")
  }
  const parsed = bodySchema.safeParse(json)
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Invalid request.", "invalid_request")
  const input = parsed.data

  const project = await getOwnedProject(user.id, input.projectId)
  if (!project) return jsonError(404, "Project not found.", "not_found")

  let screenId = input.screenId
  let screenName = input.name ?? "New screen"
  let device = input.device ?? "desktop"

  if (screenId) {
    const owned = await getOwnedScreenWithProject(user.id, input.projectId, screenId)
    if (!owned) return jsonError(404, "Screen not found.", "not_found")
    screenName = owned.screen.name
    device = owned.screen.device as typeof device
  }

  const chain = await getActiveRoleChain(user.id, "generator")
  if (chain.length === 0) {
    return jsonError(
      409,
      "No generator model is configured yet. Open Settings → Models, refresh models, pick a generator, then try again.",
      "no_model_configured"
    )
  }

  const limit = getDailyGenerationLimit()
  const used = await getDailyUsage(user.id)
  if (used >= limit) {
    return jsonError(429, `Daily generation limit reached (${limit}/day). Try again tomorrow or raise DAILY_GENERATION_LIMIT.`, "daily_limit")
  }

  if (!acquireInFlight(user.id)) {
    return jsonError(429, "A generation is already running. Wait for it to finish before starting another.", "in_flight")
  }

  try {
    if (!screenId) {
      const screen = await createScreen({
        projectId: project.id,
        name: input.name || "Untitled screen",
        device,
      })
      screenId = screen.id
      screenName = screen.name
    }
  } catch (err) {
    releaseInFlight(user.id)
    throw err
  }

  const designSystem = parseDesignSystem(project.designSystem)
  const { system, prompt } = buildGenerateMessages({
    projectName: project.name,
    projectDescription: project.description,
    designSystem,
    fidelity: project.fidelity,
    device,
    screenName,
    prompt: input.prompt,
  })

  const finalScreenId = screenId

  return ndjsonResponse(async (send, signal) => {
    try {
      const result = await streamTextWithFallback({
        userId: user.id,
        role: "generator",
        kind: "generate",
        system,
        prompt,
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        abortSignal: signal,
        onDelta: (chunk) => send({ type: "delta", text: chunk }),
      })

      const { html, css } = sanitizeFullScreen(result.text)
      if (!hasSections(html)) {
        throw new Error("The model output did not contain any valid data-section blocks after sanitising. Try rephrasing your prompt.")
      }

      const version = await saveScreenVersion({
        screenId: finalScreenId,
        html,
        css,
        prompt: input.prompt,
        kind: "generate",
        model: result.modelId,
      })
      await incrementDailyUsage(user.id)
      await touchProject(project.id)

      send({
        type: "done",
        screenId: finalScreenId,
        versionId: version.id,
        model: result.modelId,
        html,
        css,
        kind: "generate",
      })
    } finally {
      releaseInFlight(user.id)
    }
  }, request.signal)
}
