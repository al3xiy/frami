import { NextResponse, type NextRequest } from "next/server"
import { getSessionCookie } from "better-auth/cookies"

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Public share pages: never index, never cache publicly.
  if (pathname.startsWith("/p/")) {
    const res = NextResponse.next()
    res.headers.set("X-Robots-Tag", "noindex, nofollow")
    res.headers.set("Cache-Control", "private, no-store")
    return res
  }

  // Convenience redirect for the authenticated area. Real checks happen server-side.
  if (pathname.startsWith("/app")) {
    const cookie = getSessionCookie(request)
    if (!cookie) {
      const url = request.nextUrl.clone()
      url.pathname = "/sign-in"
      url.search = pathname && pathname !== "/app" ? `?next=${encodeURIComponent(pathname)}` : ""
      return NextResponse.redirect(url)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/app/:path*", "/p/:path*"],
}
