import { and, asc, desc, eq, inArray, sql } from "drizzle-orm"
import { db } from "@/db"
import { aiModels, aiRoleModels, aiSettings } from "@/db/schema/ai"
import type { AiRole, ModelTestResult } from "@/lib/design/schema"
import { DEFAULT_EXCLUDE_PATTERNS } from "./defaults"
import { fetchLiveModels, matchesExcludePattern, providerKeyFor, resolveBaseUrl } from "./provider"

export type AiSettingsRow = {
  userId: string
  baseUrl: string | null
  excludePatterns: string[]
  updatedAt: Date
}

export async function getOrCreateAiSettings(userId: string): Promise<AiSettingsRow> {
  const [existing] = await db.select().from(aiSettings).where(eq(aiSettings.userId, userId)).limit(1)
  if (existing) {
    return {
      userId: existing.userId,
      baseUrl: existing.baseUrl,
      excludePatterns: existing.excludePatterns ?? DEFAULT_EXCLUDE_PATTERNS,
      updatedAt: existing.updatedAt,
    }
  }
  await db
    .insert(aiSettings)
    .values({ userId, baseUrl: null, excludePatterns: DEFAULT_EXCLUDE_PATTERNS })
    .onConflictDoNothing()
  const [row] = await db.select().from(aiSettings).where(eq(aiSettings.userId, userId)).limit(1)
  return {
    userId,
    baseUrl: row?.baseUrl ?? null,
    excludePatterns: row?.excludePatterns ?? DEFAULT_EXCLUDE_PATTERNS,
    updatedAt: row?.updatedAt ?? new Date(),
  }
}

export async function updateAiSettings(
  userId: string,
  input: { baseUrl?: string | null; excludePatterns?: string[] }
): Promise<AiSettingsRow> {
  await getOrCreateAiSettings(userId)
  const patch: Record<string, unknown> = { updatedAt: new Date() }
  if (input.baseUrl !== undefined) patch.baseUrl = input.baseUrl || null
  if (input.excludePatterns !== undefined) {
    patch.excludePatterns = input.excludePatterns.map((p) => p.trim()).filter(Boolean).slice(0, 100)
  }
  const [row] = await db
    .update(aiSettings)
    .set(patch)
    .where(eq(aiSettings.userId, userId))
    .returning()
  return {
    userId: row.userId,
    baseUrl: row.baseUrl,
    excludePatterns: row.excludePatterns ?? DEFAULT_EXCLUDE_PATTERNS,
    updatedAt: row.updatedAt,
  }
}

export async function refreshModelsForUser(userId: string) {
  const settings = await getOrCreateAiSettings(userId)
  const { models, baseUrl, providerKey } = await fetchLiveModels(settings.baseUrl)
  const visible = models.filter((m) => !matchesExcludePattern(m, settings.excludePatterns))
  const now = new Date()

  if (visible.length > 0) {
    for (const model of visible) {
      await db
        .insert(aiModels)
        .values({
          userId,
          providerKey,
          modelId: model.modelId,
          ownedBy: model.ownedBy,
          contextWindow: model.contextWindow,
          active: true,
          fetchedAt: now,
        })
        .onConflictDoUpdate({
          target: [aiModels.userId, aiModels.providerKey, aiModels.modelId],
          set: {
            ownedBy: model.ownedBy,
            contextWindow: model.contextWindow,
            fetchedAt: now,
          },
        })
    }
  }

  // Refresh fetchedAt for existing rows of the same provider so the UI stays honest.
  await db
    .update(aiModels)
    .set({ fetchedAt: now })
    .where(and(eq(aiModels.userId, userId), eq(aiModels.providerKey, providerKey)))

  const rows = await db
    .select()
    .from(aiModels)
    .where(and(eq(aiModels.userId, userId), eq(aiModels.providerKey, providerKey)))
    .orderBy(asc(aiModels.modelId))

  return { models: rows, fetchedAt: now, baseUrl, providerKey }
}

export async function listModels(userId: string) {
  return db.select().from(aiModels).where(eq(aiModels.userId, userId)).orderBy(asc(aiModels.modelId))
}

export async function setModelActive(userId: string, modelRowId: string, active: boolean) {
  const [row] = await db
    .update(aiModels)
    .set({ active })
    .where(and(eq(aiModels.id, modelRowId), eq(aiModels.userId, userId)))
    .returning()
  return row ?? null
}

export async function saveModelTestResult(userId: string, modelId: string, result: ModelTestResult) {
  await db
    .update(aiModels)
    .set({ supportsJson: result.jsonOk, lastTest: result })
    .where(and(eq(aiModels.userId, userId), eq(aiModels.modelId, modelId)))
}

export async function getRoleAssignments(userId: string): Promise<Record<AiRole, string[]>> {
  const rows = await db
    .select()
    .from(aiRoleModels)
    .where(eq(aiRoleModels.userId, userId))
    .orderBy(asc(aiRoleModels.role), asc(aiRoleModels.priority))
  const result: Record<AiRole, string[]> = {
    generator: [],
    editor: [],
    planner: [],
    spec: [],
  }
  for (const row of rows) {
    if (row.role in result) {
      result[row.role as AiRole].push(row.modelId)
    }
  }
  return result
}

export async function setRoleModels(userId: string, role: AiRole, modelIds: string[]): Promise<string[]> {
  const unique: string[] = []
  for (const id of modelIds) {
    const trimmed = id.trim()
    if (trimmed && !unique.includes(trimmed)) unique.push(trimmed)
  }
  await db.delete(aiRoleModels).where(and(eq(aiRoleModels.userId, userId), eq(aiRoleModels.role, role)))
  if (unique.length > 0) {
    await db.insert(aiRoleModels).values(
      unique.map((modelId, index) => ({
        userId,
        role,
        modelId,
        priority: index,
      }))
    )
  }
  return unique
}

export async function getActiveRoleChain(userId: string, role: AiRole): Promise<string[]> {
  const rows = await db
    .select({ modelId: aiRoleModels.modelId, active: aiModels.active })
    .from(aiRoleModels)
    .innerJoin(
      aiModels,
      and(eq(aiModels.userId, aiRoleModels.userId), eq(aiModels.modelId, aiRoleModels.modelId))
    )
    .where(and(eq(aiRoleModels.userId, userId), eq(aiRoleModels.role, role)))
    .orderBy(asc(aiRoleModels.priority))
  return rows.filter((r) => r.active).map((r) => r.modelId)
}

export async function hasRoleConfigured(userId: string, role: AiRole): Promise<boolean> {
  const chain = await getActiveRoleChain(userId, role)
  return chain.length > 0
}

export async function getModelMeta(userId: string, modelId: string) {
  const [row] = await db
    .select()
    .from(aiModels)
    .where(and(eq(aiModels.userId, userId), eq(aiModels.modelId, modelId)))
    .limit(1)
  return row ?? null
}

export async function getModelsForIds(userId: string, modelIds: string[]) {
  if (modelIds.length === 0) return []
  return db
    .select()
    .from(aiModels)
    .where(and(eq(aiModels.userId, userId), inArray(aiModels.modelId, modelIds)))
}

export async function getLatestModelsFetch(userId: string) {
  const [row] = await db
    .select({ fetchedAt: aiModels.fetchedAt, providerKey: aiModels.providerKey })
    .from(aiModels)
    .where(eq(aiModels.userId, userId))
    .orderBy(desc(aiModels.fetchedAt))
    .limit(1)
  return row ?? null
}

export async function getEffectiveBaseUrl(userId: string): Promise<{ baseUrl: string; providerKey: string; override: string | null }> {
  const settings = await getOrCreateAiSettings(userId)
  const baseUrl = resolveBaseUrl(settings.baseUrl)
  return { baseUrl, providerKey: providerKeyFor(baseUrl), override: settings.baseUrl }
}

export async function countAiModels(userId: string): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(aiModels)
    .where(eq(aiModels.userId, userId))
  return row?.count ?? 0
}
