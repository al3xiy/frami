import { eq } from "drizzle-orm"
import { db } from "@/db"
import { screenVersions } from "@/db/schema/app"
import { getApiUser } from "@/lib/session"
import { getOwnedScreen } from "@/lib/access"
import { restoreVersion } from "@/lib/screens/save"
import { jsonError } from "@/lib/http/ndjson"

export async function POST(request: Request, { params }: { params: Promise<{ versionId: string }> }) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  const { versionId } = await params
  const [version] = await db.select().from(screenVersions).where(eq(screenVersions.id, versionId)).limit(1)
  if (!version) return jsonError(404, "Version not found.", "not_found")
  const owned = await getOwnedScreen(user.id, version.screenId)
  if (!owned) return jsonError(404, "Version not found.", "not_found")
  const restored = await restoreVersion(version.screenId, versionId)
  if (!restored) return jsonError(404, "Version not found.", "not_found")
  return Response.json({ version: restored, screenId: version.screenId, html: restored.html, css: restored.css })
}
