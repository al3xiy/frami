import { createOpenAICompatible } from "@ai-sdk/openai-compatible"
import { DEFAULT_AI_BASE_URL } from "@/config/app"

export class MissingAiKeyError extends Error {
  constructor() {
    super("AI_API_KEY is not configured on the server.")
    this.name = "MissingAiKeyError"
  }
}

export class ProviderError extends Error {
  status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.name = "ProviderError"
    this.status = status
  }
}

export function resolveBaseUrl(userBaseUrl?: string | null): string {
  const raw = (userBaseUrl || process.env.AI_BASE_URL || DEFAULT_AI_BASE_URL).trim()
  return raw.replace(/\/+$/, "")
}

export function providerKeyFor(baseUrl: string): string {
  try {
    const url = new URL(baseUrl)
    return `${url.host}${url.pathname.replace(/\/+$/, "")}`
  } catch {
    return baseUrl
  }
}

export function getApiKey(): string {
  // AI_API_KEY is the documented variable; GROQ_API_KEY is accepted as a convenience alias.
  const key = process.env.AI_API_KEY || process.env.GROQ_API_KEY
  if (!key) throw new MissingAiKeyError()
  return key
}

export function hasApiKey(): boolean {
  return Boolean(process.env.AI_API_KEY || process.env.GROQ_API_KEY)
}

export function createModel(modelId: string, userBaseUrl?: string | null) {
  const baseURL = resolveBaseUrl(userBaseUrl)
  const provider = createOpenAICompatible({
    name: "frami-provider",
    baseURL,
    apiKey: getApiKey(),
  })
  return provider.chatModel(modelId)
}

export type LiveModel = {
  modelId: string
  ownedBy: string | null
  contextWindow: number | null
}

type RawModel = {
  id?: unknown
  owned_by?: unknown
  context_window?: unknown
  context_length?: unknown
  max_context?: unknown
}

export async function fetchLiveModels(userBaseUrl?: string | null): Promise<{ models: LiveModel[]; baseUrl: string; providerKey: string }> {
  const baseUrl = resolveBaseUrl(userBaseUrl)
  const apiKey = getApiKey()
  let res: Response
  try {
    res = await fetch(`${baseUrl}/models`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    })
  } catch (err) {
    throw new ProviderError(`Could not reach the AI provider at ${baseUrl}: ${err instanceof Error ? err.message : "network error"}`)
  }

  if (!res.ok) {
    throw new ProviderError(`Provider returned ${res.status} when listing models. Check AI_BASE_URL and AI_API_KEY.`, res.status)
  }

  let json: unknown
  try {
    json = await res.json()
  } catch {
    throw new ProviderError("Provider returned an invalid JSON model list.")
  }

  const rawList: RawModel[] = Array.isArray(json)
    ? (json as RawModel[])
    : Array.isArray((json as { data?: unknown }).data)
      ? ((json as { data: RawModel[] }).data)
      : []

  const seen = new Set<string>()
  const models: LiveModel[] = []
  for (const item of rawList) {
    if (!item || typeof item !== "object") continue
    const id = typeof item.id === "string" ? item.id.trim() : ""
    if (!id || seen.has(id)) continue
    seen.add(id)
    const rawWindow = item.context_window ?? item.context_length ?? item.max_context
    const contextWindow = typeof rawWindow === "number" && Number.isFinite(rawWindow) ? Math.floor(rawWindow) : null
    models.push({
      modelId: id,
      ownedBy: typeof item.owned_by === "string" ? item.owned_by : null,
      contextWindow,
    })
  }

  return { models, baseUrl, providerKey: providerKeyFor(baseUrl) }
}

export function matchesExcludePattern(model: LiveModel, patterns: string[]): boolean {
  const haystacks = [model.modelId, model.ownedBy ?? ""].map((s) => s.toLowerCase())
  for (const raw of patterns) {
    const pattern = raw.trim()
    if (!pattern) continue
    let matched = false
    try {
      const re = new RegExp(pattern, "i")
      matched = haystacks.some((h) => re.test(h))
    } catch {
      matched = haystacks.some((h) => h.includes(pattern.toLowerCase()))
    }
    if (matched) return true
  }
  return false
}
