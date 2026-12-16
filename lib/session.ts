import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { getAuth } from "./auth"

export type SessionUser = {
  id: string
  name: string
  email: string
  image?: string | null
}

export async function getSessionForHeaders(h: Headers) {
  return getAuth().api.getSession({ headers: h })
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const h = await headers()
  const session = await getSessionForHeaders(h)
  if (!session?.user) return null
  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    image: session.user.image ?? null,
  }
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) redirect("/sign-in")
  return user
}

export async function getApiUser(request: Request): Promise<SessionUser | null> {
  const session = await getSessionForHeaders(request.headers)
  if (!session?.user) return null
  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    image: session.user.image ?? null,
  }
}
