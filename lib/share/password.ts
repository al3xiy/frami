import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto"

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex")
  const derived = scryptSync(password, salt, 64).toString("hex")
  return `scrypt$${salt}$${derived}`
}

export function verifyPassword(password: string, stored: string | null): boolean {
  if (!stored) return true
  const parts = stored.split("$")
  if (parts.length !== 3 || parts[0] !== "scrypt") return false
  const [, salt, hashHex] = parts
  try {
    const expected = Buffer.from(hashHex, "hex")
    const actual = scryptSync(password, salt, expected.length)
    return expected.length === actual.length && timingSafeEqual(expected, actual)
  } catch {
    return false
  }
}

function shareSecret() {
  return process.env.BETTER_AUTH_SECRET || "frami-local-share-secret-change-me"
}

export function unlockCookieName(token: string) {
  return `frami_share_${token.slice(0, 24)}`
}

export function createUnlockCookieValue(token: string, ttlMs = 60 * 60 * 1000): string {
  const expires = Date.now() + ttlMs
  const sig = createHmac("sha256", shareSecret()).update(`${token}:${expires}`).digest("hex")
  return `${expires}.${sig}`
}

export function verifyUnlockCookieValue(token: string, value: string | undefined | null): boolean {
  if (!value) return false
  const [expiresRaw, sig] = value.split(".")
  const expires = Number(expiresRaw)
  if (!Number.isFinite(expires) || expires < Date.now() || !sig) return false
  const expected = createHmac("sha256", shareSecret()).update(`${token}:${expires}`).digest("hex")
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

export function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {}
  if (!header) return out
  for (const part of header.split(";")) {
    const idx = part.indexOf("=")
    if (idx < 0) continue
    const key = part.slice(0, idx).trim()
    const value = part.slice(idx + 1).trim()
    if (key) out[key] = decodeURIComponent(value)
  }
  return out
}

export function hashIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "local"
  const ip = forwarded.split(",")[0].trim()
  return createHmac("sha256", shareSecret()).update(ip).digest("hex").slice(0, 24)
}
