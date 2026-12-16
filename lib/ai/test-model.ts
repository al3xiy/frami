import { generateText, streamText } from "ai"
import { db } from "@/db"
import { aiModels } from "@/db/schema/ai"
import { and, eq } from "drizzle-orm"
import { DEFAULT_DESIGN_SYSTEM } from "@/lib/design/presets"
import type { ModelTestResult } from "@/lib/design/schema"
import { flowPlanSchema } from "@/lib/flows/schema"
import { sanitizeFullScreen } from "@/lib/html/sanitize"
import { hasSections } from "@/lib/html/sections"
import { extractJsonObject } from "./json"
import { getOrCreateAiSettings, saveModelTestResult } from "./models"
import { buildModelTestMessages, JSON_ONLY_PLANNER_SYSTEM } from "./prompts"
import { createModel } from "./provider"
import { recordRun } from "./fallback"

function visibleTextLength(html: string) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim().length
}

export async function testModelForUser(userId: string, modelId: string): Promise<ModelTestResult> {
  const [modelRow] = await db
    .select()
    .from(aiModels)
    .where(and(eq(aiModels.userId, userId), eq(aiModels.modelId, modelId)))
    .limit(1)
  if (!modelRow) {
    throw new Error("Model not found. Refresh the model list first.")
  }

  const settings = await getOrCreateAiSettings(userId)
  const model = createModel(modelId, settings.baseUrl)
  const errors: string[] = []

  // 1. HTML generation benchmark using the real generation prompt.
  let raw = ""
  let firstTokenMs: number | null = null
  let totalMs = 0
  let outputTokens: number | null = null
  let inputTokens: number | null = null

  const startedAt = Date.now()
  try {
    const msgs = buildModelTestMessages(DEFAULT_DESIGN_SYSTEM)
    const result = streamText({
      model,
      system: msgs.system,
      prompt: msgs.prompt,
      maxOutputTokens: 2400,
    })
    for await (const chunk of result.textStream) {
      if (firstTokenMs === null && chunk) firstTokenMs = Date.now() - startedAt
      raw += chunk
    }
    totalMs = Date.now() - startedAt
    const usage = await Promise.resolve(result.usage).catch(() => undefined)
    outputTokens = usage?.outputTokens ?? null
    inputTokens = usage?.inputTokens ?? null
    if (!raw.trim()) errors.push("Generation returned empty output")
  } catch (err) {
    totalMs = Date.now() - startedAt
    errors.push(`Generation failed: ${err instanceof Error ? err.message : String(err)}`)
    await recordRun({
      userId,
      role: "test",
      modelId,
      kind: "model_test_html",
      status: "error",
      latencyMs: totalMs,
      firstTokenMs,
      inputTokens: null,
      outputTokens: null,
      error: errors[errors.length - 1],
    })
  }

  const sanitized = raw ? sanitizeFullScreen(raw) : { html: "", css: "" }
  const rawTextLen = visibleTextLength(raw)
  const cleanTextLen = visibleTextLength(sanitized.html)
  const retention = rawTextLen > 0 ? cleanTextLen / rawTextLen : 0
  const usesKit = /\bclass\s*=\s*["'][^"']*\bmk-[a-z0-9-]+/i.test(sanitized.html)
  const hasSectionMarkup = hasSections(sanitized.html)
  const htmlOk = hasSectionMarkup && sanitized.html.length > 50 && retention >= 0.75

  if (raw) {
    await recordRun({
      userId,
      role: "test",
      modelId,
      kind: "model_test_html",
      status: htmlOk ? "success" : "error",
      latencyMs: totalMs,
      firstTokenMs,
      inputTokens,
      outputTokens,
      error: errors.length > 0 ? errors.join("; ") : null,
    })
  }

  // 2. Tiny JSON workflow plan.
  let jsonOk = false
  const jsonStarted = Date.now()
  try {
    const result = await generateText({
      model,
      system: JSON_ONLY_PLANNER_SYSTEM,
      prompt:
        'Plan a 4-screen workflow for a Kenyan salon booking app: "welcome, sign up, choose service, confirmation". Return JSON only.',
      maxOutputTokens: 900,
    })
    const parsed = extractJsonObject(result.text)
    const validated = flowPlanSchema.safeParse(parsed)
    jsonOk = validated.success && validated.data.screens.length >= 2
    if (!jsonOk) errors.push("JSON plan failed schema validation")
    await recordRun({
      userId,
      role: "test",
      modelId,
      kind: "model_test_json",
      status: jsonOk ? "success" : "error",
      latencyMs: Date.now() - jsonStarted,
      firstTokenMs: null,
      inputTokens: result.usage?.inputTokens ?? null,
      outputTokens: result.usage?.outputTokens ?? null,
      error: jsonOk ? null : "JSON plan failed schema validation",
    })
  } catch (err) {
    errors.push(`JSON task failed: ${err instanceof Error ? err.message : String(err)}`)
    await recordRun({
      userId,
      role: "test",
      modelId,
      kind: "model_test_json",
      status: "error",
      latencyMs: Date.now() - jsonStarted,
      firstTokenMs: null,
      inputTokens: null,
      outputTokens: null,
      error: errors[errors.length - 1],
    })
  }

  const tokensPerSecond =
    outputTokens && totalMs > 0 ? Math.round((outputTokens / (totalMs / 1000)) * 10) / 10 : null

  const result: ModelTestResult = {
    testedAt: new Date().toISOString(),
    htmlOk,
    usesKit,
    hasSections: hasSectionMarkup,
    retention: Math.round(retention * 100) / 100,
    firstTokenMs,
    totalMs,
    tokensPerSecond,
    outputTokens,
    jsonOk,
    errors,
    summary: htmlOk
      ? jsonOk
        ? "Strong: clean HTML with Mockup Kit and valid JSON."
        : "Good HTML; JSON task needs checking."
      : jsonOk
        ? "JSON works; HTML output needs review."
        : "Needs review: HTML and JSON benchmarks had issues.",
  }

  await saveModelTestResult(userId, modelId, result)
  return result
}
