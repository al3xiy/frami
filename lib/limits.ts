import { and, eq, sql } from "drizzle-orm"
import { db } from "@/db"
import { usageDaily } from "@/db/schema/app"

export function getDailyGenerationLimit(): number {
  const raw = Number(process.env.DAILY_GENERATION_LIMIT)
  if (Number.isFinite(raw) && raw > 0) return Math.floor(raw)
  return 60
}

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10)
}

export async function getDailyUsage(userId: string): Promise<number> {
  const [row] = await db
    .select({ generations: usageDaily.generations })
    .from(usageDaily)
    .where(and(eq(usageDaily.userId, userId), eq(usageDaily.day, todayKey())))
    .limit(1)
  return row?.generations ?? 0
}

export async function incrementDailyUsage(userId: string): Promise<void> {
  await db
    .insert(usageDaily)
    .values({ userId, day: todayKey(), generations: 1 })
    .onConflictDoUpdate({
      target: [usageDaily.userId, usageDaily.day],
      set: { generations: sql`${usageDaily.generations} + 1` },
    })
}

const globalForLimits = globalThis as unknown as { __framiInFlight?: Set<string> }
const inFlight: Set<string> = globalForLimits.__framiInFlight ?? new Set<string>()
globalForLimits.__framiInFlight = inFlight

export function acquireInFlight(userId: string): boolean {
  if (inFlight.has(userId)) return false
  inFlight.add(userId)
  return true
}

export function releaseInFlight(userId: string): void {
  inFlight.delete(userId)
}

const globalForRate = globalThis as unknown as { __framiRate?: Map<string, number[]> }
const rateBuckets: Map<string, number[]> = globalForRate.__framiRate ?? new Map<string, number[]>()
globalForRate.__framiRate = rateBuckets

export function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now()
  const bucket = (rateBuckets.get(key) ?? []).filter((t) => now - t < windowMs)
  if (bucket.length >= limit) {
    rateBuckets.set(key, bucket)
    return false
  }
  bucket.push(now)
  rateBuckets.set(key, bucket)
  return true
}
