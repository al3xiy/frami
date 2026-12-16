import { z } from "zod"
import { getApiUser } from "@/lib/session"
import { getOrCreateAiSettings, updateAiSettings } from "@/lib/ai/models"
import { jsonError } from "@/lib/http/ndjson"

const patchSchema = z.object({
  baseUrl: z.string().trim().max(400).nullable().optional(),
  excludePatterns: z.array(z.string().trim().min(1).max(120)).max(100).optional(),
})

export async function GET(request: Request) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  const settings = await getOrCreateAiSettings(user.id)
  return Response.json({ settings })
}

export async function PATCH(request: Request) {
  const user = await getApiUser(request)
  if (!user) return jsonError(401, "Unauthorized", "unauthorized")
  let json: unknown
  try {
    json = await request.json()
  } catch {
    return jsonError(400, "Invalid JSON body.")
  }
  const parsed = patchSchema.safeParse(json)
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Invalid request.")
  const baseUrl = parsed.data.baseUrl?.trim() || null
  if (baseUrl) {
    try {
      const url = new URL(baseUrl)
      if (!/^https?:$/.test(url.protocol)) throw new Error("bad protocol")
    } catch {
      return jsonError(400, "Base URL must be a valid http(s) URL.")
    }
  }
  const settings = await updateAiSettings(user.id, {
    baseUrl,
    excludePatterns: parsed.data.excludePatterns,
  })
  return Response.json({ settings })
}
