import { z } from "zod"
import { getApiUser } from "@/lib/session"
import { getOwnedScreenWithProject } from "@/lib/access"
import { saveScreenVersion, touchProject } from "@/lib/screens/save"
import { friendlyAiError, streamTextWithFallback } from "@/lib/ai/fallback"
import { ensureAutoConfigured } from "@/lib/ai/auto"
import { roleAvailable } from "@/lib/ai/role-check"
import { buildEditMessages, buildSectionMessages } from "@/lib/ai/prompts"
import { extractFragment, extractStyleBlocks, sanitizeFullScreen, sanitizeScreenCss, sanitizeScreenHtml } from "@/lib/html/sanitize"
import { extractSectionIds, getSection, hasSections, replaceSection, scanSections } from "@/lib/html/sections"
import { parseDesignSystem } from "@/lib/design/presets"
import { MAX_OUTPUT_TOKENS, MAX_PROMPT_LENGTH } from "@/config/app"
import { acquireInFlight, getDailyGenerationLimit, getDailyUsage, incrementDailyUsage, releaseInFlight } from "@/lib/limits"
import { jsonError, ndjsonResponse } from "@/lib/http/ndjson"
import { generateArtifactSpec } from "@/lib/render/generate-spec"
import { renderArtifact } from "@/lib/render/render"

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

  try {
    await ensureAutoConfigured(user.id)
  } catch (err) {
    const friendly = friendlyAiError(err)
    return jsonError(friendly.status, friendly.message, friendly.code)
  }
  if (!(await roleAvailable(user.id, "editor"))) {
    return jsonError(409, "No editor or generator model is available. Refresh models in Settings → Models.", "no_model_configured")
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

  const existingSpec = (screen as { spec?: unknown }).spec ?? null
  const specViews = existingSpec && typeof existingSpec === "object"
    ? (existingSpec as { views?: { id?: string; name?: string }[] }).views ?? []
    : []
  const sectionViewId = input.mode === "section" && input.sectionId ? input.sectionId.replace(/^view-/, "") : null
  const specSectionView = sectionViewId ? specViews.find((v) => v?.id === sectionViewId) : null
  const canSpecEdit = Boolean(existingSpec) && (input.mode === "edit" || (input.mode === "section" && specSectionView))

  return ndjsonResponse(async (send, signal) => {
    try {
      // Structured edit: update the artifact spec first, then re-render with the studio system.
      if (canSpecEdit && existingSpec) {
        try {
          send({ type: "status", message: input.mode === "section" ? "Reworking this view…" : "Reworking the artifact…" })
          const specInstruction =
            input.mode === "section" && specSectionView
              ? `Focus on the "${specSectionView.name || specSectionView.id}" view (id "${specSectionView.id}"). Apply this change to that view's blocks, content and visuals while keeping it fully functional, rich and consistent with the rest: ${instruction}`
              : instruction
          const specResult = await generateArtifactSpec({
            userId: user.id,
            projectName: project.name,
            projectDescription: project.description,
            designSystem,
            fidelity: project.fidelity,
            device: screen.device,
            artifactName: screen.name,
            prompt: input.prompt || instruction,
            editInstruction: specInstruction,
            currentSpec: existingSpec,
          })
          const rendered = renderArtifact(specResult.spec, designSystem)
          const html = sanitizeScreenHtml(rendered.html)
          const css = sanitizeScreenCss(rendered.css)
          if (!hasSections(html)) throw new Error("Edited artifact had no sections")
          const version = await saveScreenVersion({
            screenId: screen.id,
            html,
            css,
            spec: specResult.spec,
            prompt: instruction,
            kind: input.mode === "section" ? "section" : "edit",
            model: specResult.modelId,
          })
          await incrementDailyUsage(user.id)
          await touchProject(project.id)
          send({
            type: "done",
            screenId: screen.id,
            versionId: version.id,
            model: specResult.modelId,
            html,
            css,
            kind: input.mode === "section" ? "section" : "edit",
          })
          return
        } catch (specErr) {
          if (signal.aborted) throw specErr
          send({ type: "status", message: "Applying a live HTML edit…" })
        }
      }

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
        spec: null,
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
