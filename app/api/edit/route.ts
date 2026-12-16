import { z } from "zod"
import { getApiUser } from "@/lib/session"
import { getOwnedScreenWithProject } from "@/lib/access"
import { saveScreenVersion, touchProject } from "@/lib/screens/save"
import { streamTextWithFallback } from "@/lib/ai/fallback"
import { roleAvailable } from "@/lib/ai/role-check"
import { buildEditMessages, buildSectionMessages } from "@/lib/ai/prompts"
import { extractFragment, extractStyleBlocks, sanitizeFullScreen, sanitizeScreenHtml } from "@/lib/html/sanitize"
import { extractSectionIds, getSection, hasSections, replaceSection, scanSections } from "@/lib/html/sections"
import { parseDesignSystem } from "@/lib/design/presets"
import { MAX_OUTPUT_TOKENS, MAX_PROMPT_LENGTH } from "@/config/app"
import { acquireInFlight, getDailyGenerationLimit, getDailyUsage, incrementDailyUsage, releaseInFlight } from "@/lib/limits"
import { jsonError, ndjsonResponse } from "@/lib/http/ndjson"

export const runtime = "nodejs"
export const maxDuration = 120

const bodySchema = z.object({
  projectId: z.string().uuid(),
  screenId: z.string().uuid(),
  mode: z.enum(["edit", "section"]),
  prompt: z.string().trim().max(MAX_PROMPT_LENGTH).optional(),
  sectionId: z.string().trim().max(80).optional(),
  quickAction: z.string().trim().max(120).optional(),
})

export async function POST(request: Request) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Sign in to edit screens.", "unauthorized")

  let json: unknown
  try {
    json = await request.json()
  } catch {
    return jsonError(400, "Invalid JSON body.")
  }
  const parsed = bodySchema.safeParse(json)
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Invalid request.", "invalid_request")
  const input = parsed.data

  const owned = await getOwnedScreenWithProject(user.id, input.projectId, input.screenId)
  if (!owned) return jsonError(404, "Screen not found.", "not_found")
  const { screen, project } = owned

  const instruction = (input.prompt || input.quickAction || "").trim()
  if (!instruction) return jsonError(400, "Describe the change you want.", "invalid_request")

  if (input.mode === "section") {
    if (!input.sectionId) return jsonError(400, "Pick a section to regenerate.", "invalid_request")
    if (!getSection(screen.html, input.sectionId)) {
      return jsonError(404, `Section "${input.sectionId}" was not found in this screen.`, "section_not_found")
    }
  }

  if (!(await roleAvailable(user.id, "editor"))) {
    return jsonError(409, "No editor or generator model is configured. Open Settings → Models.", "no_model_configured")
  }

  const limit = getDailyGenerationLimit()
  if ((await getDailyUsage(user.id)) >= limit) {
    return jsonError(429, `Daily generation limit reached (${limit}/day).`, "daily_limit")
  }
  if (!acquireInFlight(user.id)) {
    return jsonError(429, "A generation is already running for your account.", "in_flight")
  }

  const designSystem = parseDesignSystem(project.designSystem)
  const common = {
    projectName: project.name,
    projectDescription: project.description,
    designSystem,
    fidelity: project.fidelity,
    device: screen.device as "desktop" | "tablet" | "mobile",
    screenName: screen.name,
  }

  let messages: { system: string; prompt: string }
  if (input.mode === "section" && input.sectionId) {
    const section = getSection(screen.html, input.sectionId)!
    messages = buildSectionMessages({
      ...common,
      sectionId: input.sectionId,
      sectionHtml: section.html,
      currentCss: screen.css,
      otherSectionIds: extractSectionIds(screen.html).filter((id) => id !== input.sectionId),
      instruction,
    })
  } else {
    messages = buildEditMessages({
      ...common,
      currentHtml: screen.html,
      currentCss: screen.css,
      instruction,
    })
  }

  return ndjsonResponse(async (send, signal) => {
    try {
      const result = await streamTextWithFallback({
        userId: user.id,
        role: "editor",
        kind: input.mode === "section" ? "section" : "edit",
        system: messages.system,
        prompt: messages.prompt,
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        abortSignal: signal,
        onDelta: (chunk) => send({ type: "delta", text: chunk }),
      })

      let finalHtml = ""
      let finalCss = screen.css

      if (input.mode === "section" && input.sectionId) {
        const fragment = extractFragment(result.text)
        const { html: onlyHtml } = extractStyleBlocks(fragment)
        let replacement = sanitizeScreenHtml(onlyHtml)
        if (!getSection(replacement, input.sectionId)) {
          // Try to repair a missing/renamed data-section id on the first section.
          const first = scanSections(replacement)[0]
          if (first) {
            const openTag = replacement.match(/<section\b[^>]*>/i)?.[0]
            if (openTag) {
              const repairedOpen = /\bdata-section\s*=/.test(openTag)
                ? openTag.replace(/\bdata-section\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/i, `data-section="${input.sectionId}"`)
                : openTag.replace("<section", `<section data-section="${input.sectionId}"`)
              replacement = replacement.replace(openTag, repairedOpen)
            }
          }
        }
        replacement = extractFragment(replacement).trim()
        if (!/^<section\b/i.test(replacement) || !getSection(replacement, input.sectionId)) {
          throw new Error("The model did not return a replacement section with the same data-section id. Try again.")
        }
        const spliced = replaceSection(screen.html, input.sectionId, replacement)
        if (!spliced.replaced) {
          throw new Error("Could not locate the target section to replace.")
        }
        finalHtml = spliced.html
        finalCss = screen.css
      } else {
        const clean = sanitizeFullScreen(result.text)
        if (!hasSections(clean.html)) {
          throw new Error("The edited output lost all data-section blocks after sanitising. Try a smaller change.")
        }
        finalHtml = clean.html
        finalCss = clean.css
      }

      const version = await saveScreenVersion({
        screenId: screen.id,
        html: finalHtml,
        css: finalCss,
        prompt: instruction,
        kind: input.mode === "section" ? "section" : "edit",
        model: result.modelId,
      })
      await incrementDailyUsage(user.id)
      await touchProject(project.id)

      send({
        type: "done",
        screenId: screen.id,
        versionId: version.id,
        model: result.modelId,
        html: finalHtml,
        css: finalCss,
        kind: input.mode === "section" ? "section" : "edit",
      })
    } finally {
      releaseInFlight(user.id)
    }
  }, request.signal)
}
