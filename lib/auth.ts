import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { nextCookies } from "better-auth/next-js"
import { getDb } from "@/db"
import { account, session, user, verification } from "@/db/schema/auth"
import { APP_URL_FALLBACK } from "@/config/app"

let cachedAuth: ReturnType<typeof createAuth> | null = null

function createAuth() {
  const googleConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
  const baseURL = process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || APP_URL_FALLBACK

  return betterAuth({
    baseURL,
    secret: process.env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: { user, session, account, verification },
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
    socialProviders: googleConfigured
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID as string,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
          },
        }
      : {},
    trustedOrigins: [baseURL, process.env.NEXT_PUBLIC_APP_URL || APP_URL_FALLBACK],
    plugins: [nextCookies()],
  })
}

export function getAuth() {
  if (!cachedAuth) cachedAuth = createAuth()
  return cachedAuth
}

export function isGoogleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
}
