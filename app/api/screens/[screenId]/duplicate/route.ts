import { getApiUser } from "@/lib/session"
import { getOwnedScreen } from "@/lib/access"
import { duplicateScreenRow, touchProject } from "@/lib/screens/save"
import { jsonError } from "@/lib/http/ndjson"

export async function POST(request: Request, { params }: { params: Promise<{ screenId: string }> }) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  const { screenId } = await params
  const owned = await getOwnedScreen(user.id, screenId)
  if (!owned) return jsonError(404, "Screen not found.", "not_found")
  const screen = await duplicateScreenRow(screenId, owned.project.id)
  if (!screen) return jsonError(404, "Screen not found.", "not_found")
  await touchProject(owned.project.id)
  return Response.json({ screen })
}
