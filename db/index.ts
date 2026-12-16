import { neon } from "@neondatabase/serverless"
import { drizzle as drizzleHttp } from "drizzle-orm/neon-http"
import type { NeonHttpDatabase } from "drizzle-orm/neon-http"
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres"
import { Pool as PgPool } from "pg"
import * as schema from "./schema"

export type Database = NeonHttpDatabase<typeof schema>

function isLocalUrl(url: string) {
  return /(^|@|\/\/)(localhost|127\.0\.0\.1|0\.0\.0\.0)(:|\/|$)/.test(url)
}

function createDb(): Database {
  const url = process.env.DATABASE_URL
  if (!url) {
    throw new Error("DATABASE_URL is not set")
  }
  if (isLocalUrl(url)) {
    const pool = new PgPool({ connectionString: url })
    return drizzlePg(pool, { schema }) as unknown as Database
  }
  const sql = neon(url)
  return drizzleHttp(sql, { schema })
}

let cached: Database | null = null

export function getDb(): Database {
  if (!cached) cached = createDb()
  return cached
}

/**
 * Lazy proxy so importing the db module never requires env vars at build time
 * (route handlers and server components only touch it at request time).
 */
export const db = new Proxy({} as Database, {
  get(_target, prop) {
    const instance = getDb() as unknown as Record<PropertyKey, unknown>
    const value = instance[prop]
    if (typeof value === "function") {
      return value.bind(instance)
    }
    return value
  },
})

export { schema }
export { isLocalUrl }
