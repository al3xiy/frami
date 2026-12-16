import { NextResponse } from "next/server"
import { z } from "zod"
import { getValidShare } from "@/lib/share/access"
import { createUnlockCookieValue, hashIp, unlockCookieName, verifyPassword } from "@/lib/share/password"
import { checkRateLimit } from "@/lib/limits"

const bodySchema = z.object({ password: z.string().max(128) })

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const valid = await getValidShare(token)
  if (!valid) return Response.json({ error: "This link is no longer available." }, { status: 404 })
  const { link } = valid
  if (!link.passwordHash) return Response.json({ ok: true })

  if (!checkRateLimit(`unlock:${token}:${hashIp(request)}`, 10, 5 * 60 * 1000)) {
    return Response.json({ error: "Too many attempts. Try again in a few minutes." }, { status: 429 })
  }

  let json: unknown
  try {
    json = await request.json()
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 })
  }
  const parsed = bodySchema.safeParse(json)
  if (!parsed.success) return Response.json({ error: "Enter the password." }, { status: 400 })
  if (!verifyPassword(parsed.data.password, link.passwordHash)) {
    return Response.json({ error: "That password is not correct." }, { status: 401 })
  }

  const res = NextResponse.json({ ok: true })
  res.cookies.set(unlockCookieName(token), createUnlockCookieValue(token), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60,
  })
  return res
}
