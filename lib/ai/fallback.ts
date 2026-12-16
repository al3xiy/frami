import { streamText, generateText, type LanguageModelUsage } from "ai"
import { db } from "@/db"
import { aiRuns } from "@/db/schema/ai"
import { MAX_OUTPUT_TOKENS } from "@/config/app"
import type { AiRole } from "@/lib/design/schema"
import { getActiveRoleChain, getOrCreateAiSettings } from "./models"
import { createModel, MissingAiKeyError } from "./provider"

export class NoModelConfiguredError extends Error {
  constructor(role: AiRole) {
    super(`No active model is assigned to the ${role} role. Open Settings → Models to pick one.`)
    this.name = "NoModelConfiguredError"
  }
}

export class AllModelsFailedError extends Error {
  rateLimited: boolean
  constructor(role: AiRole, rateLimited: boolean, detail?: string) {
    super(
      rateLimited
        ? `All configured ${role} models are rate limited right now. Wait a minute, or add a fallback model in Settings → Models.`
        : `Every ${role} model failed${detail ? `: ${detail}` : "."}`
    )
    this.name = "AllModelsFailedError"
    this.rateLimited = rateLimited
  }
}

export type RunUsage = {
  inputTokens: number | null
  outputTokens: number | null
}

function extractStatus(err: unknown): number | null {
  if (!err || typeof err !== "object") return null
  const e = err as Record<string, unknown>
  const candidates = [e.statusCode, e.status, (e.cause as Record<string, unknown> | undefined)?.statusCode, (e.cause as Record<string, unknown> | undefined)?.status]
  for (const c of candidates) {
    if (typeof c === "number" && Number.isFinite(c)) return c
  }
  return null
}

function extractMessage(err: unknown): string {
  if (err instanceof Error) return err.message
  if (typeof err === "string") return err
  try {
    return JSON.stringify(err)
  } catch {
    return "Unknown error"
  }
}

export function isRateLimitError(err: unknown): boolean {
  const status = extractStatus(err)
  if (status === 429) return true
  const msg = extractMessage(err).toLowerCase()
  return msg.includes("rate limit") || msg.includes("rate_limit") || msg.includes("429") || msg.includes("too many requests")
}

export function isRetryableError(err: unknown): boolean {
  if (err instanceof MissingAiKeyError) return false
  const status = extractStatus(err)
  if (status === 429) return true
  if (status !== null && status >= 500 && status < 600) return true
  if (status === 408 || status === 409) return true
  if (status === 404) return true
  if (status === 401 || status === 403) return false
  const msg = extractMessage(err).toLowerCase()
  return (
    msg.includes("timeout") ||
    msg.includes("timed out") ||
    msg.includes("abort") ||
    msg.includes("network") ||
    msg.includes("fetch failed") ||
    msg.includes("econnreset") ||
    msg.includes("malformed") ||
    msg.includes("overloaded") ||
    msg.includes("429") ||
    msg.includes("rate limit") ||
    msg.includes("503") ||
    msg.includes("502") ||
    msg.includes("500")
  )
}

function extractRetryAfterMs(err: unknown): number | null {
  if (!err || typeof err !== "object") return null
  const e = err as Record<string, unknown>
  const headers = (e.responseHeaders ?? e.headers ?? (e.cause as Record<string, unknown> | undefined)?.responseHeaders) as
    | Record<string, string>
    | Headers
    | undefined
  if (!headers) return null
  let raw: string | null = null
  if (typeof (headers as Headers).get === "function") {
    raw = (headers as Headers).get("retry-after")
  } else if (typeof headers === "object") {
    const key = Object.keys(headers).find((k) => k.toLowerCase() === "retry-after")
    if (key) raw = (headers as Record<string, string>)[key]
  }
  if (!raw) return null
  const seconds = Number(raw)
  if (Number.isFinite(seconds)) return seconds * 1000
  const dateMs = Date.parse(raw)
  if (Number.isFinite(dateMs)) return Math.max(0, dateMs - Date.now())
  return null
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function usageNumbers(usage: LanguageModelUsage | undefined): RunUsage {
  return {
    inputTokens: usage?.inputTokens ?? null,
    outputTokens: usage?.outputTokens ?? null,
  }
}

export async function recordRun(input: {
  userId: string
  role: string
  modelId: string
  kind: string
  status: "success" | "error"
  latencyMs: number | null
  firstTokenMs: number | null
  inputTokens: number | null
  outputTokens: number | null
  error?: string | null
}) {
  try {
    await db.insert(aiRuns).values({
      userId: input.userId,
      role: input.role,
      modelId: input.modelId,
      kind: input.kind,
      status: input.status,
      latencyMs: input.latencyMs === null ? null : Math.round(input.latencyMs),
      firstTokenMs: input.firstTokenMs === null ? null : Math.round(input.firstTokenMs),
      inputTokens: input.inputTokens,
      outputTokens: input.outputTokens,
      error: input.error ? input.error.slice(0, 800) : null,
    })
  } catch {
    // Observability logging must never break generation.
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)
    promise.then(
      (v) => {
        clearTimeout(timer)
        resolve(v)
      },
      (e) => {
        clearTimeout(timer)
        reject(e)
      }
    )
  })
}

const FIRST_TOKEN_TIMEOUT_MS = 25_000
const IDLE_TIMEOUT_MS = 45_000
const RETRY_AFTER_CAP_MS = 4_000

export type StreamWithFallbackArgs = {
  userId: string
  role: AiRole
  kind: string
  system: string
  prompt: string
  maxOutputTokens?: number
  abortSignal?: AbortSignal
  onDelta?: (chunk: string) => void
  validateText?: (text: string) => string | null
}

export type StreamWithFallbackResult = {
  modelId: string
  text: string
  usage: RunUsage
  firstTokenMs: number | null
  latencyMs: number
}

async function resolveChain(userId: string, role: AiRole): Promise<string[]> {
  let chain = await getActiveRoleChain(userId, role)
  if (chain.length === 0 && role !== "generator") {
    // Until a dedicated model is assigned to an auxiliary role, reuse the generator chain.
    chain = await getActiveRoleChain(userId, "generator")
  }
  if (chain.length === 0) throw new NoModelConfiguredError(role)
  return chain
}

export async function streamTextWithFallback(args: StreamWithFallbackArgs): Promise<StreamWithFallbackResult> {
  const chain = await resolveChain(args.userId, args.role)
  const settings = await getOrCreateAiSettings(args.userId)
  const baseUrl = settings.baseUrl

  let allRateLimited = true
  let lastError = ""
  let lastWasRateLimit = false

  for (const modelId of chain) {
    let attempt = 0
    while (attempt < 2) {
      attempt++
      const startedAt = Date.now()
      let firstTokenAt: number | null = null
      let text = ""
      let emitted = false
      try {
        const model = createModel(modelId, baseUrl)
        const result = streamText({
          model,
          system: args.system,
          prompt: args.prompt,
          maxOutputTokens: args.maxOutputTokens ?? MAX_OUTPUT_TOKENS,
          abortSignal: args.abortSignal,
        })
        const iterator = result.textStream[Symbol.asyncIterator]()
        while (true) {
          const next = await withTimeout(
            iterator.next(),
            emitted ? IDLE_TIMEOUT_MS : FIRST_TOKEN_TIMEOUT_MS,
            emitted ? "Model stream" : "First token"
          )
          if (next.done) break
          const chunk = next.value
          if (!chunk) continue
          if (firstTokenAt === null) firstTokenAt = Date.now()
          text += chunk
          emitted = true
          args.onDelta?.(chunk)
        }
        if (!text.trim()) {
          throw new Error("Model returned an empty response")
        }
        const validationError = args.validateText?.(text) ?? null
        if (validationError) {
          throw new Error(`Malformed result: ${validationError}`)
        }
        const usage = usageNumbers(await Promise.resolve(result.usage).catch(() => undefined))
        const latencyMs = Date.now() - startedAt
        await recordRun({
          userId: args.userId,
          role: args.role,
          modelId,
          kind: args.kind,
          status: "success",
          latencyMs,
          firstTokenMs: firstTokenAt ? firstTokenAt - startedAt : null,
          inputTokens: usage.inputTokens,
          outputTokens: usage.outputTokens,
        })
        return {
          modelId,
          text,
          usage,
          firstTokenMs: firstTokenAt ? firstTokenAt - startedAt : null,
          latencyMs,
        }
      } catch (err) {
        const rateLimited = isRateLimitError(err)
        const message = extractMessage(err)
        lastError = message
        lastWasRateLimit = rateLimited
        if (!rateLimited) allRateLimited = false
        await recordRun({
          userId: args.userId,
          role: args.role,
          modelId,
          kind: args.kind,
          status: "error",
          latencyMs: Date.now() - startedAt,
          firstTokenMs: firstTokenAt ? firstTokenAt - startedAt : null,
          inputTokens: null,
          outputTokens: null,
          error: message,
        })

        if (args.abortSignal?.aborted) {
          throw new Error("Generation cancelled")
        }

        if (rateLimited && attempt === 1) {
          const retryAfter = extractRetryAfterMs(err)
          const waitMs = Math.min(retryAfter ?? 1200, RETRY_AFTER_CAP_MS)
          await sleep(waitMs)
          continue
        }

        if (emitted) {
          // Partial output was already streamed; cannot transparently switch models.
          throw new Error(`Generation was interrupted: ${message}`)
        }

        if (!isRetryableError(err) && !rateLimited) {
          throw err
        }
        break
      }
    }
  }

  throw new AllModelsFailedError(args.role, allRateLimited && lastWasRateLimit, lastError)
}

export type GenerateWithFallbackArgs = {
  userId: string
  role: AiRole
  kind: string
  system: string
  prompt: string
  maxOutputTokens?: number
  validateText?: (text: string) => string | null
}

export async function generateTextWithFallback(args: GenerateWithFallbackArgs): Promise<{ modelId: string; text: string; usage: RunUsage }> {
  const chain = await resolveChain(args.userId, args.role)
  const settings = await getOrCreateAiSettings(args.userId)
  const baseUrl = settings.baseUrl

  let allRateLimited = true
  let lastWasRateLimit = false
  let lastError = ""

  for (const modelId of chain) {
    let attempt = 0
    while (attempt < 2) {
      attempt++
      const startedAt = Date.now()
      try {
        const model = createModel(modelId, baseUrl)
        const result = await withTimeout(
          generateText({
            model,
            system: args.system,
            prompt: args.prompt,
            maxOutputTokens: args.maxOutputTokens ?? MAX_OUTPUT_TOKENS,
          }),
          IDLE_TIMEOUT_MS,
          "Model response"
        )
        const text = result.text
        if (!text.trim()) throw new Error("Model returned an empty response")
        const validationError = args.validateText?.(text) ?? null
        if (validationError) throw new Error(`Malformed result: ${validationError}`)
        const usage = usageNumbers(result.usage)
        const latencyMs = Date.now() - startedAt
        await recordRun({
          userId: args.userId,
          role: args.role,
          modelId,
          kind: args.kind,
          status: "success",
          latencyMs,
          firstTokenMs: null,
          inputTokens: usage.inputTokens,
          outputTokens: usage.outputTokens,
        })
        return { modelId, text, usage }
      } catch (err) {
        const rateLimited = isRateLimitError(err)
        const message = extractMessage(err)
        lastError = message
        lastWasRateLimit = rateLimited
        if (!rateLimited) allRateLimited = false
        await recordRun({
          userId: args.userId,
          role: args.role,
          modelId,
          kind: args.kind,
          status: "error",
          latencyMs: Date.now() - startedAt,
          firstTokenMs: null,
          inputTokens: null,
          outputTokens: null,
          error: message,
        })
        if (rateLimited && attempt === 1) {
          const retryAfter = extractRetryAfterMs(err)
          await sleep(Math.min(retryAfter ?? 1200, RETRY_AFTER_CAP_MS))
          continue
        }
        if (!isRetryableError(err) && !rateLimited && !(err instanceof Error && err.message.startsWith("Malformed result"))) {
          throw err
        }
        break
      }
    }
  }

  throw new AllModelsFailedError(args.role, allRateLimited && lastWasRateLimit, lastError)
}

export function friendlyAiError(err: unknown): { status: number; code: string; message: string } {
  if (err instanceof NoModelConfiguredError) {
    return { status: 409, code: "no_model_configured", message: err.message }
  }
  if (err instanceof AllModelsFailedError) {
    return { status: err.rateLimited ? 429 : 502, code: err.rateLimited ? "rate_limited" : "all_models_failed", message: err.message }
  }
  if (err instanceof MissingAiKeyError) {
    return { status: 503, code: "missing_api_key", message: "AI_API_KEY is not configured on the server. Add it to your environment and restart." }
  }
  return { status: 502, code: "ai_error", message: extractMessage(err) || "AI request failed." }
}
