import { and, asc, desc, eq, inArray, sql } from "drizzle-orm"
import { db } from "@/db"
import { withTransaction } from "@/db/tx"
import { projects, screenVersions, screens } from "@/db/schema/app"
import { MAX_VERSIONS_PER_SCREEN } from "@/config/app"
import { slugify } from "@/lib/html/sections"

export type VersionKind = "generate" | "edit" | "section" | "restore" | "manual"

export async function uniqueScreenSlug(projectId: string, desired: string): Promise<string> {
  const base = slugify(desired)
  const rows = await db
    .select({ slug: screens.slug })
    .from(screens)
    .where(eq(screens.projectId, projectId))
  const existing = new Set(rows.map((r) => r.slug))
  if (!existing.has(base)) return base
  let n = 2
  while (existing.has(`${base}-${n}`)) n++
  return `${base}-${n}`
}

export async function createScreen(input: {
  projectId: string
  name: string
  slug?: string
  device?: string
  position?: number
}) {
  const slug = await uniqueScreenSlug(input.projectId, input.slug || input.name)
  let position = input.position
  if (position === undefined) {
    const [row] = await db
      .select({ max: sql<number>`coalesce(max(${screens.position}), -1)` })
      .from(screens)
      .where(eq(screens.projectId, input.projectId))
    position = (row?.max ?? -1) + 1
  }
  const [screen] = await db
    .insert(screens)
    .values({
      projectId: input.projectId,
      name: input.name.trim() || "Untitled screen",
      slug,
      device: input.device ?? "desktop",
      position,
    })
    .returning()
  return screen
}

export async function saveScreenVersion(input: {
  screenId: string
  html: string
  css: string
  spec?: unknown | null
  prompt?: string | null
  kind: VersionKind
  model?: string | null
}) {
  return withTransaction(async (tx) => {
    const [version] = await tx
      .insert(screenVersions)
      .values({
        screenId: input.screenId,
        html: input.html,
        css: input.css,
        spec: input.spec ?? null,
        prompt: input.prompt ?? null,
        kind: input.kind,
        model: input.model ?? null,
      })
      .returning()

    await tx
      .update(screens)
      .set({
        html: input.html,
        css: input.css,
        spec: input.spec ?? null,
        currentVersionId: version.id,
        updatedAt: new Date(),
      })
      .where(eq(screens.id, input.screenId))

    // Cap version history at 50 per screen.
    const all = await tx
      .select({ id: screenVersions.id })
      .from(screenVersions)
      .where(eq(screenVersions.screenId, input.screenId))
      .orderBy(desc(screenVersions.createdAt))
    const excess = all.slice(MAX_VERSIONS_PER_SCREEN).map((v) => v.id)
    if (excess.length > 0) {
      await tx.delete(screenVersions).where(inArray(screenVersions.id, excess))
    }
    return version
  })
}

export async function restoreVersion(screenId: string, versionId: string) {
  const [version] = await db
    .select()
    .from(screenVersions)
    .where(and(eq(screenVersions.id, versionId), eq(screenVersions.screenId, screenId)))
    .limit(1)
  if (!version) return null
  return saveScreenVersion({
    screenId,
    html: version.html,
    css: version.css,
    spec: version.spec ?? null,
    prompt: version.prompt ? `Restored version: ${version.prompt}` : "Restored previous version",
    kind: "restore",
    model: version.model,
  })
}

export async function listVersionsForScreen(screenId: string, limit = 50) {
  return db
    .select()
    .from(screenVersions)
    .where(eq(screenVersions.screenId, screenId))
    .orderBy(desc(screenVersions.createdAt))
    .limit(limit)
}

export async function duplicateScreenRow(screenId: string, projectId: string) {
  const [original] = await db
    .select()
    .from(screens)
    .where(and(eq(screens.id, screenId), eq(screens.projectId, projectId)))
    .limit(1)
  if (!original) return null
  const created = await createScreen({
    projectId,
    name: `${original.name} copy`,
    slug: `${original.slug}-copy`,
    device: original.device,
  })
  const [updated] = await db
    .update(screens)
    .set({ html: original.html, css: original.css, spec: original.spec ?? null, updatedAt: new Date() })
    .where(eq(screens.id, created.id))
    .returning()
  await saveScreenVersion({
    screenId: created.id,
    html: original.html,
    css: original.css,
    spec: original.spec ?? null,
    prompt: `Duplicated from ${original.name}`,
    kind: "manual",
    model: null,
  })
  const [fresh] = await db.select().from(screens).where(eq(screens.id, created.id)).limit(1)
  return fresh ?? updated
}

export async function reorderScreens(projectId: string, orderedIds: string[]) {
  for (let i = 0; i < orderedIds.length; i++) {
    await db
      .update(screens)
      .set({ position: i, updatedAt: new Date() })
      .where(and(eq(screens.id, orderedIds[i]), eq(screens.projectId, projectId)))
  }
}

export async function getProjectScreens(projectId: string) {
  return db
    .select()
    .from(screens)
    .where(eq(screens.projectId, projectId))
    .orderBy(asc(screens.position), asc(screens.createdAt))
}

export async function touchProject(projectId: string) {
  await db.update(projects).set({ updatedAt: new Date() }).where(eq(projects.id, projectId))
}
